import { startGame } from '@/lib/game/gameLogic'
import { NextRequest, NextResponse } from 'next/server'

// 게임 시작
export async function POST(request: NextRequest) {
  try {
    const { roomId } = await request.json()

    if (!roomId) {
      return NextResponse.json(
        { error: '방 ID가 필요합니다' },
        { status: 400 }
      )
    }

    await startGame(roomId)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}


