'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Room, Player, GameLog } from '@/types/game'

export function useRealtimeRoom(roomId: string) {
  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [logs, setLogs] = useState<GameLog[]>([])
  const supabase = createClient()

  useEffect(() => {
    if (!roomId) return

    // 초기 데이터 로드
    const loadData = async () => {
      // 방 정보
      const { data: roomData } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single()

      if (roomData) setRoom(roomData)

      // 플레이어 목록
      const { data: playersData } = await supabase
        .from('players')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at')

      if (playersData) setPlayers(playersData)

      // 게임 로그
      const { data: logsData } = await supabase
        .from('game_logs')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (logsData) setLogs(logsData.reverse())
    }

    loadData()

    // Realtime 구독
    const roomChannel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setRoom(payload.new as Room)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`
        },
        async () => {
          // 플레이어 목록 다시 가져오기
          const { data } = await supabase
            .from('players')
            .select('*')
            .eq('room_id', roomId)
            .order('created_at')
          if (data) setPlayers(data)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_logs',
          filter: `room_id=eq.${roomId}`
        },
        (payload) => {
          setLogs((prev) => [...prev, payload.new as GameLog])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(roomChannel)
    }
  }, [roomId, supabase])

  return { room, players, logs }
}


