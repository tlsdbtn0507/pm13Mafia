import { Role } from '@/types/game'

// 역할별 인원수 계산
export function assignRoles(playerCount: number): Role[] {
  if (playerCount < 6) {
    throw new Error('최소 6명이 필요합니다')
  }

  const roles: Role[] = []
  
  // 마피아 수 계산 (총 인원의 약 1/3, 최소 2명)
  const mafiaCount = Math.max(2, Math.floor(playerCount / 3))
  
  // 역할 배정
  roles.push(...Array(mafiaCount).fill('mafia'))
  roles.push('doctor')
  roles.push('police')
  
  // 나머지는 시민
  const citizenCount = playerCount - mafiaCount - 2
  roles.push(...Array(citizenCount).fill('citizen'))
  
  // 셔플
  return shuffle(roles)
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

