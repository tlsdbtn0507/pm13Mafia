'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Room } from '@/types/game'

export default function Home() {
  const [nickname, setNickname] = useState('')
  const [roomName, setRoomName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [rooms, setRooms] = useState<Room[]>([])
  const [isRoomsLoading, setIsRoomsLoading] = useState(false)
  const router = useRouter()

  // 방 목록 불러오기
  useEffect(() => {
    const fetchRooms = async () => {
      setIsRoomsLoading(true)
      try {
        const res = await fetch('/api/rooms', { method: 'GET' })
        if (!res.ok) throw new Error('방 목록을 불러오지 못했습니다')
        const { rooms } = await res.json()
        setRooms(rooms ?? [])
      } catch (e) {
        console.error(e)
      } finally {
        setIsRoomsLoading(false)
      }
    }
    fetchRooms()
  }, [])

  const handleCreateRoom = async () => {
    if (!nickname || !roomName) {
      alert('닉네임과 방 이름을 입력해주세요')
      return
    }

    setIsCreating(true)
    try {
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      // 방 생성
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: roomName,
          hostId: userId
        })
      })

      const { room } = await res.json()

      // 플레이어 참가
      await fetch(`/api/rooms/${room.id}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          nickname
        })
      })

      // 방으로 이동
      router.push(`/room/${room.id}?userId=${userId}&nickname=${encodeURIComponent(nickname)}`)
    } catch (error) {
      console.error('방 생성 실패:', error)
      alert('방 생성에 실패했습니다')
    } finally {
      setIsCreating(false)
    }
  }

  const handleJoinRoom = async (roomId: string) => {
    if (!nickname) {
      alert('닉네임을 먼저 입력하세요')
      return
    }

    try {
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      // 플레이어 참가
      const joinRes = await fetch(`/api/rooms/${roomId}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, nickname })
      })
      if (!joinRes.ok) {
        const err = await joinRes.json().catch(() => ({}))
        throw new Error(err?.error || '참가에 실패했습니다')
      }

      // 방으로 이동
      router.push(`/room/${roomId}?userId=${userId}&nickname=${encodeURIComponent(nickname)}`)
    } catch (error) {
      console.error('방 참가 실패:', error)
      alert('방 참가에 실패했습니다')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 w-full max-w-2xl">
        <h1 className="text-4xl font-bold text-white text-center mb-8">
          🎭 마피아 게임
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* 좌측: 방 생성 */}
          <div className="space-y-4">
            <div>
              <label className="block text-white text-sm font-medium mb-2">
                닉네임
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50"
                placeholder="닉네임을 입력하세요"
              />
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                방 이름
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50"
                placeholder="방 이름을 입력하세요"
              />
            </div>

            <button
              onClick={handleCreateRoom}
              disabled={isCreating}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? '생성 중...' : '방 만들기'}
            </button>
          </div>

          {/* 우측: 방 목록 */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold text-white">대기 중인 방</h2>
              <button
                className="text-white/80 text-sm hover:text-white"
                onClick={async () => {
                  setIsRoomsLoading(true)
                  try {
                    const res = await fetch('/api/rooms')
                    const { rooms } = await res.json()
                    setRooms(rooms ?? [])
                  } finally {
                    setIsRoomsLoading(false)
                  }
                }}
              >
                새로고침
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-auto pr-1">
              {isRoomsLoading ? (
                <div className="text-white/80">불러오는 중...</div>
              ) : rooms.length === 0 ? (
                <div className="text-white/70">대기 중인 방이 없습니다.</div>
              ) : (
                rooms.map((room) => (
                  <div key={room.id} className="flex items-center justify-between bg-white/10 rounded-lg p-3 border border-white/20">
                    <div>
                      <div className="text-white font-medium">{room.name}</div>
                      <div className="text-white/60 text-xs">생성: {new Date(room.created_at).toLocaleString()}</div>
                    </div>
                    <button
                      onClick={() => handleJoinRoom(room.id)}
                      className="px-3 py-2 rounded-md bg-emerald-500 text-white text-sm hover:bg-emerald-600"
                    >
                      참여하기
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


