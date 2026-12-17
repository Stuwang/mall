import type { BoardView } from '../boardView'
import { inBounds, offset, type Square } from '../coord'
import type { Side } from '../side'
import { canLand } from './land'
import { Piece } from './piece'

/**
 * 日字：先走正交一格（马腿），再斜一步到落点。
 * 马腿上有子则这个方向不能走。腿走出棋盘不算蹩腿。
 */
const JUMPS: ReadonlyArray<{ leg: readonly [number, number]; to: readonly [number, number] }> = [
  { leg: [0, 1], to: [-1, 2] },
  { leg: [0, 1], to: [1, 2] },
  { leg: [0, -1], to: [-1, -2] },
  { leg: [0, -1], to: [1, -2] },
  { leg: [1, 0], to: [2, -1] },
  { leg: [1, 0], to: [2, 1] },
  { leg: [-1, 0], to: [-2, -1] },
  { leg: [-1, 0], to: [-2, 1] },
]

/** 马：走日，蹩腿不可走。 */
export class Horse extends Piece {
  constructor(side: Side) {
    super(side, 'horse')
  }

  label(): string {
    return '马'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const jump of JUMPS) {
      const leg = offset(from, jump.leg[0], jump.leg[1])
      if (inBounds(leg) && board.at(leg)) {
        continue
      }
      const to = offset(from, jump.to[0], jump.to[1])
      if (canLand(board, this.side, to)) {
        out.push(to)
      }
    }
    return out
  }
}
