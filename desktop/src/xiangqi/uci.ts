import type { Move } from './move'
import type { Square } from './coord'

/** 传给皮卡鱼 `go` 的限制。0 表示这一项不限制。 */
export interface EngineLimits {
  /** 搜索层数。一方走一着算 1 层。 */
  depth: number
  /** 这一步最多想多少毫秒。 */
  movetimeMs: number
  /** 这一步最多访问多少个节点。 */
  nodes: number
}

export const DEFAULT_LIMITS: EngineLimits = {
  depth: 8,
  movetimeMs: 800,
  nodes: 0,
}

const UCI_MOVE = /^[a-i][0-9][a-i][0-9]$/

/** 皮卡鱼坐标：file a–i，rank 0–9，红方底线是 0。和本棋盘一致。 */
export function squareToUci(sq: Square): string {
  return `${String.fromCharCode(97 + sq.file)}${sq.rank}`
}

export function moveToUci(move: Move): string {
  return squareToUci(move.from) + squareToUci(move.to)
}

export function moveFromUci(uci: string): Move | null {
  if (!UCI_MOVE.test(uci)) {
    return null
  }
  return {
    from: { file: uci.charCodeAt(0) - 97, rank: Number(uci[1]) },
    to: { file: uci.charCodeAt(2) - 97, rank: Number(uci[3]) },
  }
}

export function positionCommand(moves: readonly Move[]): string {
  if (moves.length === 0) {
    return 'position startpos'
  }
  return `position startpos moves ${moves.map(moveToUci).join(' ')}`
}

/** 三项都是 0 时改用 800 毫秒，避免 `go infinite` 一直不停。 */
export function goCommand(limits: EngineLimits): string {
  const parts = ['go']
  if (limits.depth > 0) {
    parts.push('depth', String(limits.depth))
  }
  if (limits.movetimeMs > 0) {
    parts.push('movetime', String(limits.movetimeMs))
  }
  if (limits.nodes > 0) {
    parts.push('nodes', String(limits.nodes))
  }
  if (parts.length === 1) {
    parts.push('movetime', '800')
  }
  return parts.join(' ')
}

export function parseBestMove(line: string): string | null {
  const match = /^bestmove\s+(\S+)/.exec(line.trim())
  if (!match) {
    return null
  }
  const uci = match[1]
  if (!uci || uci === '(none)' || uci === '0000') {
    return null
  }
  return uci
}
