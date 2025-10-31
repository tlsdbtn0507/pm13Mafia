import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createAdminClient()

// 플레이어 참가
export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const { userId, nickname } = await request.json()
    const { roomId } = params

    if (!userId || !nickname) {
      return NextResponse.json(
        { error: '사용자 ID와 닉네임이 필요합니다' },
        { status: 400 }
      )
    }

    // 중복 참가 체크
    const { data: existing } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .single()

    if (existing) {
      return NextResponse.json({ player: existing })
    }

    const { data: player, error } = await supabase
      .from('players')
      .insert({
        room_id: roomId,
        user_id: userId,
        nickname,
        role: 'none',
        is_alive: true
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ player })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

// 플레이어 목록 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const { roomId } = params

    const { data: players, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at')

    if (error) throw error

    return NextResponse.json({ players })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}


