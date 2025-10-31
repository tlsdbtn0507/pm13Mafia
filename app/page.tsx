'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const [nickname, setNickname] = useState('')
  const [roomName, setRoomName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const router = useRouter()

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h1 className="text-4xl font-bold text-white text-center mb-8">
          🎭 마피아 게임
        </h1>
        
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
      </div>
    </div>
  )
}


