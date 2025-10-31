import { createAdminClient } from '@/lib/supabase/admin'
import { assignRoles } from './roles'
import { Role, GamePhase } from '@/types/game'

const supabase = createAdminClient()

// 게임 시작
export async function startGame(roomId: string) {
  // 플레이어 목록 가져오기
  const { data: players, error: playersError } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at')

  if (playersError || !players || players.length < 6) {
    throw new Error('게임 시작에는 최소 6명이 필요합니다')
  }

  // 역할 배정
  const roles = assignRoles(players.length)
  
  // 플레이어에게 역할 부여
  const updatePromises = players.map((player, index) =>
    supabase
      .from('players')
      .update({ role: roles[index] as Role })
      .eq('id', player.id)
  )
  
  await Promise.all(updatePromises)

  // 방 상태를 밤으로 변경
  const timerEnd = new Date()
  timerEnd.setSeconds(timerEnd.getSeconds() + 30) // 30초 타이머

  const { error: roomError } = await supabase
    .from('rooms')
    .update({
      phase: 'night',
      round: 1,
      timer_end_at: timerEnd.toISOString()
    })
    .eq('id', roomId)

  if (roomError) throw roomError

  // 게임 로그
  await supabase.from('game_logs').insert({
    room_id: roomId,
    round: 1,
    phase: 'night',
    action_type: 'game_start',
    description: '게임이 시작되었습니다'
  })

  return { success: true }
}

// 밤 행동 처리 (마피아 킬, 의사 힐, 경찰 조사)
export async function processNightActions(roomId: string) {
  const { data: room } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .single()

  if (!room || room.phase !== 'night') {
    throw new Error('밤 시간이 아닙니다')
  }

  // 플레이어들의 밤 행동 가져오기
  const { data: players } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .eq('is_alive', true)

  if (!players) return

  // 마피아 킬 대상 찾기
  const mafiaPlayers = players.filter(p => p.role === 'mafia' && p.is_alive)
  const killTargets = mafiaPlayers
    .map(p => p.night_action_target_id)
    .filter(Boolean) as string[]

  // 가장 많이 지목된 대상
  const killTargetId = getMostVoted(killTargets)

  // 의사 힐 대상
  const doctor = players.find(p => p.role === 'doctor' && p.is_alive)
  const healTargetId = doctor?.night_action_target_id

  // 실제로 죽는 사람 (힐 받으면 안 죽음)
  let killedPlayerId: string | null = null
  if (killTargetId && killTargetId !== healTargetId) {
    killedPlayerId = killTargetId
    await supabase
      .from('players')
      .update({ is_alive: false })
      .eq('id', killedPlayerId)
  }

  // 경찰 조사 결과 (실제로는 클라이언트에만 전달)
  const police = players.find(p => p.role === 'police' && p.is_alive)
  const investigateTargetId = police?.night_action_target_id
  let investigationResult: string | null = null
  if (investigateTargetId) {
    const target = players.find(p => p.id === investigateTargetId)
    investigationResult = target?.role === 'mafia' ? 'mafia' : 'citizen'
  }

  // 방 상태를 밤 결과로 변경
  const timerEnd = new Date()
  timerEnd.setSeconds(timerEnd.getSeconds() + 10)

  await supabase
    .from('rooms')
    .update({
      phase: 'night_result',
      timer_end_at: timerEnd.toISOString()
    })
    .eq('id', roomId)

  // 게임 로그
  await supabase.from('game_logs').insert({
    room_id: roomId,
    round: room.round,
    phase: 'night_result',
    action_type: 'night_result',
    target_id: killedPlayerId,
    description: killedPlayerId 
      ? '누군가가 죽었습니다' 
      : '무사히 밤이 지나갔습니다'
  })

  return {
    killed: killedPlayerId,
    investigationResult: investigationResult ? {
      targetId: investigateTargetId,
      result: investigationResult
    } : null
  }
}

// 투표 처리
export async function processVoting(roomId: string) {
  const { data: room } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .single()

  if (!room || room.phase !== 'voting') {
    throw new Error('투표 시간이 아닙니다')
  }

  // 살아있는 플레이어들의 투표 가져오기
  const { data: players } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .eq('is_alive', true)

  if (!players) return

  const votes = players
    .map(p => p.vote_target_id)
    .filter(Boolean) as string[]

  const exiledPlayerId = getMostVoted(votes)

  if (exiledPlayerId) {
    await supabase
      .from('players')
      .update({ is_alive: false })
      .eq('id', exiledPlayerId)

    const exiledPlayer = players.find(p => p.id === exiledPlayerId)
    
    await supabase.from('game_logs').insert({
      room_id: roomId,
      round: room.round,
      phase: 'day_result',
      action_type: 'exile',
      target_id: exiledPlayerId,
      description: `${exiledPlayer?.nickname}님이 추방되었습니다`
    })
  }

  // 다음 라운드로 (또는 게임 종료 체크)
  const alivePlayers = players.filter(p => p.is_alive && p.id !== exiledPlayerId)
  const mafiaCount = alivePlayers.filter(p => p.role === 'mafia').length
  const citizenCount = alivePlayers.length - mafiaCount

  if (mafiaCount === 0) {
    // 시민 승리
    await supabase
      .from('rooms')
      .update({ phase: 'finished' })
      .eq('id', roomId)
  } else if (mafiaCount >= citizenCount) {
    // 마피아 승리
    await supabase
      .from('rooms')
      .update({ phase: 'finished' })
      .eq('id', roomId)
  } else {
    // 다음 밤으로
    const timerEnd = new Date()
    timerEnd.setSeconds(timerEnd.getSeconds() + 30)

    await supabase
      .from('rooms')
      .update({
        phase: 'night',
        round: room.round + 1,
        timer_end_at: timerEnd.toISOString()
      })
      .eq('id', roomId)

    // 투표 초기화
    await supabase
      .from('players')
      .update({ vote_target_id: null, night_action_target_id: null })
      .eq('room_id', roomId)
  }

  return { exiled: exiledPlayerId }
}

// 가장 많이 투표받은 대상 찾기
function getMostVoted(votes: string[]): string | null {
  if (votes.length === 0) return null

  const voteCount: Record<string, number> = {}
  votes.forEach(vote => {
    voteCount[vote] = (voteCount[vote] || 0) + 1
  })

  const maxVotes = Math.max(...Object.values(voteCount))
  const winners = Object.entries(voteCount)
    .filter(([_, count]) => count === maxVotes)
    .map(([id]) => id)

  // 동점이면 null (투표 무효)
  return winners.length === 1 ? winners[0] : null
}

// 페이즈 전환 (타이머 기반)
export async function advancePhase(roomId: string) {
  const { data: room } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .single()

  if (!room) return

  switch (room.phase) {
    case 'night':
      await processNightActions(roomId)
      break
    case 'night_result':
      // 낮으로 전환
      const dayTimerEnd = new Date()
      dayTimerEnd.setSeconds(dayTimerEnd.getSeconds() + 60)
      await supabase
        .from('rooms')
        .update({
          phase: 'day',
          timer_end_at: dayTimerEnd.toISOString()
        })
        .eq('id', roomId)
      break
    case 'day':
      // 투표로 전환
      const voteTimerEnd = new Date()
      voteTimerEnd.setSeconds(voteTimerEnd.getSeconds() + 30)
      await supabase
        .from('rooms')
        .update({
          phase: 'voting',
          timer_end_at: voteTimerEnd.toISOString()
        })
        .eq('id', roomId)
      break
    case 'voting':
      await processVoting(roomId)
      break
    case 'day_result':
      // 다음 밤으로 (또는 게임 종료)
      const nightTimerEnd = new Date()
      nightTimerEnd.setSeconds(nightTimerEnd.getSeconds() + 30)
      await supabase
        .from('rooms')
        .update({
          phase: 'night',
          round: room.round + 1,
          timer_end_at: nightTimerEnd.toISOString()
        })
        .eq('id', roomId)
      break
  }
}

