import type { BoardView } from '../boardView'
import { hasCrossedRiver, offset, type Square } from '../coord'
import { forward, type Side } from '../side'
import { canLand } from './land'
import { Piece } from './piece'

/** 兵/卒：未过河只能向前一格；过河后可以左右，不能后退。 */
export class Pawn extends Piece {
  constructor(side: Side) {
    super(side, 'pawn')
  }

  label(): string {
    return this.side === 'red' ? '兵' : '卒'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    const ahead = offset(from, 0, forward(this.side))
    if (canLand(board, this.side, ahead)) {
      out.push(ahead)
    }
    if (hasCrossedRiver(this.side, from.rank)) {
      for (const df of [-1, 1]) {
        const side = offset(from, df, 0)
        if (canLand(board, this.side, side)) {
          out.push(side)
        }
      }
    }
    return out
  }
}
