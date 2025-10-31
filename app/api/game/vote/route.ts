import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createAdminClient()

// 투표
export async function POST(request: NextRequest) {
  try {
    const { roomId, playerId, targetId } = await request.json()

    if (!roomId || !playerId || !targetId) {
      return NextResponse.json(
        { error: '필수 파라미터가 누락되었습니다' },
        { status: 400 }
      )
    }

    // 플레이어 확인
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

    if (!room || room.phase !== 'voting') {
      return NextResponse.json(
        { error: '투표 시간이 아닙니다' },
        { status: 400 }
      )
    }

    // 투표 저장
    const { error } = await supabase
      .from('players')
      .update({ vote_target_id: targetId })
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

