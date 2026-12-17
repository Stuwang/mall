import type { BoardView } from '../boardView'
import { DIAGONAL, inPalace, offset, type Square } from '../coord'
import type { Side } from '../side'
import { canLand } from './land'
import { Piece } from './piece'

/** 仕/士：九宫内斜走一格。 */
export class Advisor extends Piece {
  constructor(side: Side) {
    super(side, 'advisor')
  }

  label(): string {
    return this.side === 'red' ? '仕' : '士'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const [df, dr] of DIAGONAL) {
      const to = offset(from, df, dr)
      if (!inPalace(this.side, to)) {
        continue
      }
      if (canLand(board, this.side, to)) {
        out.push(to)
      }
    }
    return out
  }
}
