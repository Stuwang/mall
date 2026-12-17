import type { BoardView } from '../boardView'
import { BLACK_OWN_RANK_MIN, inBounds, offset, RED_OWN_RANK_MAX, type Square } from '../coord'
import type { Side } from '../side'
import { canLand } from './land'
import { Piece } from './piece'

/** 田字：眼在对角一格，落点在对角两格。眼上有子就不能走。 */
const JUMPS: ReadonlyArray<{ eye: readonly [number, number]; to: readonly [number, number] }> = [
  { eye: [1, 1], to: [2, 2] },
  { eye: [1, -1], to: [2, -2] },
  { eye: [-1, 1], to: [-2, 2] },
  { eye: [-1, -1], to: [-2, -2] },
]

/** 相/象：走田，塞眼不可走，不能过河。 */
export class Elephant extends Piece {
  constructor(side: Side) {
    super(side, 'elephant')
  }

  label(): string {
    return this.side === 'red' ? '相' : '象'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const jump of JUMPS) {
      const to = offset(from, jump.to[0], jump.to[1])
      if (!inBounds(to) || !this.onOwnSide(to)) {
        continue
      }
      const eye = offset(from, jump.eye[0], jump.eye[1])
      // 出界的眼位按空处理，和落点出界分开判断。
      if (inBounds(eye) && board.at(eye)) {
        continue
      }
      if (canLand(board, this.side, to)) {
        out.push(to)
      }
    }
    return out
  }

  private onOwnSide(to: Square): boolean {
    if (this.side === 'red') {
      return to.rank <= RED_OWN_RANK_MAX
    }
    return to.rank >= BLACK_OWN_RANK_MIN
  }
}
