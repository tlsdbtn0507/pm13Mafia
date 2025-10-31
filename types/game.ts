export type Role = 'mafia' | 'citizen' | 'doctor' | 'police' | 'none'
export type GamePhase = 'lobby' | 'night' | 'day' | 'voting' | 'night_result' | 'day_result' | 'finished'

export interface Player {
  id: string
  room_id: string
  user_id: string
  nickname: string
  role: Role
  is_alive: boolean
  vote_target_id?: string | null
  night_action_target_id?: string | null
  created_at: string
}

export interface Room {
  id: string
  name: string
  host_id: string
  phase: GamePhase
  round: number
  timer_end_at?: string | null
  created_at: string
  updated_at: string
}

export interface GameLog {
  id: string
  room_id: string
  round: number
  phase: GamePhase
  action_type: string
  actor_id?: string | null
  target_id?: string | null
  description: string
  created_at: string
}


