import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createAdminClient()

// 방 생성
export async function POST(request: NextRequest) {
  try {
    const { name, hostId } = await request.json()

    if (!name || !hostId) {
      return NextResponse.json(
        { error: '방 이름과 호스트 ID가 필요합니다' },
        { status: 400 }
      )
    }

    const { data: room, error } = await supabase
      .from('rooms')
      .insert({
        name,
        host_id: hostId,
        phase: 'lobby'
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ room })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

// 방 목록 조회
export async function GET() {
  try {
    const { data: rooms, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('phase', 'lobby')
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) throw error

    return NextResponse.json({ rooms })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}


