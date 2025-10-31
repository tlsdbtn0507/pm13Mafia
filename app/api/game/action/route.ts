import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createAdminClient()

// 밤 행동 (마피아 킬, 의사 힐, 경찰 조사)
export async function POST(request: NextRequest) {
  try {
    const { roomId, playerId, targetId, actionType } = await request.json()

    if (!roomId || !playerId || !targetId || !actionType) {
      return NextResponse.json(
        { error: '필수 파라미터가 누락되었습니다' },
        { status: 400 }
      )
    }

    // 플레이어 역할 확인
    const { data: player } = await supabase
      .from('players')
      .select('*')
      .eq('id', playerId)
      .single()

    if (!player || !player.is_alive) {
      return NextResponse.json(
        { error: '유효하지 않은 플레이어입니다' },
        { status: 400 }
      )
    }

    // 방 상태 확인
    const { data: room } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .single()

    if (!room || room.phase !== 'night') {
      return NextResponse.json(
        { error: '밤 시간이 아닙니다' },
        { status: 400 }
      )
    }

    // 역할에 따른 행동 검증
    if (actionType === 'kill' && player.role !== 'mafia') {
      return NextResponse.json(
        { error: '마피아만 킬할 수 있습니다' },
        { status: 400 }
      )
    }
    if (actionType === 'heal' && player.role !== 'doctor') {
      return NextResponse.json(
        { error: '의사만 힐할 수 있습니다' },
        { status: 400 }
      )
    }
    if (actionType === 'investigate' && player.role !== 'police') {
      return NextResponse.json(
        { error: '경찰만 조사할 수 있습니다' },
        { status: 400 }
      )
    }

    // 행동 저장
    const { error } = await supabase
      .from('players')
      .update({ night_action_target_id: targetId })
      .eq('id', playerId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
