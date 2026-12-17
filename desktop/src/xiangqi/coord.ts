import type { Side } from './side'

/** 从左到右 9 路。 */
export const FILES = 9
/** 从红方底线到黑方底线 10 行。rank 0 是红方底线。 */
export const RANKS = 10

/** 九宫左右边界（含）。 */
export const PALACE_FILE_MIN = 3
export const PALACE_FILE_MAX = 5

/** 红方河界一侧的最大 rank（含）。再往上就是过河。 */
export const RED_OWN_RANK_MAX = 4
/** 黑方河界一侧的最小 rank（含）。 */
export const BLACK_OWN_RANK_MIN = 5

export interface Square {
  file: number
  rank: number
}

export function inBounds(sq: Square): boolean {
  return sq.file >= 0 && sq.file < FILES && sq.rank >= 0 && sq.rank < RANKS
}

export function sameSquare(a: Square, b: Square): boolean {
  return a.file === b.file && a.rank === b.rank
}

export function offset(from: Square, fileDelta: number, rankDelta: number): Square {
  return { file: from.file + fileDelta, rank: from.rank + rankDelta }
}

/** 九宫：红 rank 0–2，黑 rank 7–9，file 都是 3–5。 */
export function inPalace(side: Side, sq: Square): boolean {
  if (sq.file < PALACE_FILE_MIN || sq.file > PALACE_FILE_MAX) {
    return false
  }
  if (side === 'red') {
    return sq.rank >= 0 && sq.rank <= 2
  }
  return sq.rank >= 7 && sq.rank <= 9
}

/** 兵/卒是否已经过河。红 rank ≥ 5，黑 rank ≤ 4。 */
export function hasCrossedRiver(side: Side, rank: number): boolean {
  return side === 'red' ? rank > RED_OWN_RANK_MAX : rank < BLACK_OWN_RANK_MIN
}

export const ORTHOGONAL: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
]

export const DIAGONAL: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]
