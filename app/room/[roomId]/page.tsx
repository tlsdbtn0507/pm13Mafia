'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useRealtimeRoom } from '@/hooks/useRealtimeRoom'
import { Player, Role } from '@/types/game'

export default function RoomPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const roomId = params.roomId as string
  const userId = searchParams.get('userId') || ''
  const nickname = searchParams.get('nickname') || ''

  const { room, players, logs } = useRealtimeRoom(roomId)
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const timerInterval = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const player = players.find(p => p.user_id === userId)
    setCurrentPlayer(player || null)
  }, [players, userId])

  useEffect(() => {
    if (!room?.timer_end_at) return

    const updateTimer = () => {
      const endTime = new Date(room.timer_end_at!).getTime()
      const now = Date.now()
      const remaining = Math.max(0, Math.floor((endTime - now) / 1000))
      setTimeLeft(remaining)

      // 타이머 종료 시 자동 페이즈 진행
      if (remaining === 0 && room.phase !== 'lobby' && room.phase !== 'finished') {
        fetch('/api/game/advance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId })
        })
      }
    }

    updateTimer()
    timerInterval.current = setInterval(updateTimer, 1000)

    return () => {
      if (timerInterval.current) {
        clearInterval(timerInterval.current)
      }
    }
  }, [room?.timer_end_at, room?.phase, roomId])

  const handleStartGame = async () => {
    if (room?.host_id !== userId) {
      alert('방장만 게임을 시작할 수 있습니다')
      return
    }

    try {
      await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId })
      })
    } catch (error) {
      console.error('게임 시작 실패:', error)
    }
  }

  const handleNightAction = async (actionType: 'kill' | 'heal' | 'investigate') => {
    if (!currentPlayer || !selectedTarget) return

    try {
      await fetch('/api/game/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          playerId: currentPlayer.id,
          targetId: selectedTarget,
          actionType
        })
      })
      setSelectedTarget(null)
    } catch (error) {
      console.error('행동 실패:', error)
    }
  }

  const handleVote = async () => {
    if (!currentPlayer || !selectedTarget) return

    try {
      await fetch('/api/game/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          playerId: currentPlayer.id,
          targetId: selectedTarget
        })
      })
      setSelectedTarget(null)
    } catch (error) {
      console.error('투표 실패:', error)
    }
  }

  const alivePlayers = players.filter(p => p.is_alive)
  const roleNames: Record<Role, string> = {
    mafia: '마피아',
    citizen: '시민',
    doctor: '의사',
    police: '경찰',
    none: '없음'
  }

  const phaseNames: Record<string, string> = {
    lobby: '로비',
    night: '밤',
    day: '낮 (토론)',
    voting: '투표',
    night_result: '밤 결과',
    day_result: '낮 결과',
    finished: '게임 종료'
  }

  if (!room) {
    return <div className="min-h-screen flex items-center justify-center text-white">로딩 중...</div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 mb-4">
          <h1 className="text-2xl font-bold text-white">{room.name}</h1>
          <div className="text-white/80 text-sm mt-1">
            페이즈: {phaseNames[room.phase]} | 라운드: {room.round}
            {timeLeft > 0 && ` | 남은 시간: ${timeLeft}초`}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 플레이어 목록 */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
              <h2 className="text-xl font-bold text-white mb-4">플레이어 목록</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {players.map((player) => (
                  <div
                    key={player.id}
                    className={`p-3 rounded-lg ${
                      !player.is_alive
                        ? 'bg-red-900/30 opacity-50'
                        : player.id === currentPlayer?.id
                        ? 'bg-blue-500/30 ring-2 ring-blue-500'
                        : 'bg-white/10'
                    }`}
                  >
                    <div className="text-white font-medium">{player.nickname}</div>
                    {currentPlayer?.role === 'mafia' && player.role === 'mafia' && (
                      <div className="text-red-300 text-xs mt-1">👹 마피아</div>
                    )}
                    {!player.is_alive && (
                      <div className="text-red-300 text-xs mt-1">💀 사망</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 액션 영역 */}
            {room.phase === 'night' && currentPlayer?.is_alive && (
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <h2 className="text-xl font-bold text-white mb-4">
                  {currentPlayer.role === 'mafia' && '👹 마피아: 킬할 대상을 선택하세요'}
                  {currentPlayer.role === 'doctor' && '💊 의사: 힐할 대상을 선택하세요'}
                  {currentPlayer.role === 'police' && '👮 경찰: 조사할 대상을 선택하세요'}
                  {currentPlayer.role === 'citizen' && '😴 시민: 기다리세요'}
                </h2>
                
                {currentPlayer.role !== 'citizen' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {alivePlayers
                        .filter(p => p.id !== currentPlayer.id)
                        .map((player) => (
                          <button
                            key={player.id}
                            onClick={() => setSelectedTarget(player.id)}
                            className={`p-2 rounded ${
                              selectedTarget === player.id
                                ? 'bg-purple-500'
                                : 'bg-white/10 hover:bg-white/20'
                            } text-white`}
                          >
                            {player.nickname}
                          </button>
                        ))}
                    </div>
                    {selectedTarget && (
                      <button
                        onClick={() => {
                          if (currentPlayer.role === 'mafia') handleNightAction('kill')
                          if (currentPlayer.role === 'doctor') handleNightAction('heal')
                          if (currentPlayer.role === 'police') handleNightAction('investigate')
                        }}
                        className="w-full bg-purple-500 text-white font-bold py-2 rounded hover:bg-purple-600"
                      >
                        확인
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {room.phase === 'voting' && currentPlayer?.is_alive && (
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <h2 className="text-xl font-bold text-white mb-4">투표할 대상을 선택하세요</h2>
                <div className="grid grid-cols-2 gap-2">
                  {alivePlayers
                    .filter(p => p.id !== currentPlayer.id)
                    .map((player) => (
                      <button
                        key={player.id}
                        onClick={() => setSelectedTarget(player.id)}
                        className={`p-2 rounded ${
                          selectedTarget === player.id
                            ? 'bg-red-500'
                            : 'bg-white/10 hover:bg-white/20'
                        } text-white`}
                      >
                        {player.nickname}
                      </button>
                    ))}
                </div>
                {selectedTarget && (
                  <button
                    onClick={handleVote}
                    className="w-full mt-4 bg-red-500 text-white font-bold py-2 rounded hover:bg-red-600"
                  >
                    투표하기
                  </button>
                )}
              </div>
            )}

            {room.phase === 'lobby' && room.host_id === userId && (
              <button
                onClick={handleStartGame}
                disabled={players.length < 6}
                className="w-full bg-green-500 text-white font-bold py-3 rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                게임 시작 ({players.length}/6+)
              </button>
            )}
          </div>

          {/* 사이드바 */}
          <div className="space-y-4">
            {/* 내 정보 */}
            {currentPlayer && (
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <h2 className="text-xl font-bold text-white mb-2">내 정보</h2>
                <div className="text-white">
                  <div>닉네임: {currentPlayer.nickname}</div>
                  <div>역할: {roleNames[currentPlayer.role]}</div>
                  <div>상태: {currentPlayer.is_alive ? '생존' : '사망'}</div>
                </div>
              </div>
            )}

            {/* 게임 로그 */}
            <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 max-h-96 overflow-y-auto">
              <h2 className="text-xl font-bold text-white mb-2">게임 로그</h2>
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="text-white/80 text-sm">
                    {log.description}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

