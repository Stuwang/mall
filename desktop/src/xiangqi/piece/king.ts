import type { BoardView } from '../boardView'
import { inPalace, offset, ORTHOGONAL, type Square } from '../coord'
import type { Side } from '../side'
import { canLand } from './land'
import { Piece } from './piece'

/** 帅/将：九宫内直走一格。 */
export class King extends Piece {
  constructor(side: Side) {
    super(side, 'king')
  }

  label(): string {
    return this.side === 'red' ? '帅' : '将'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const [df, dr] of ORTHOGONAL) {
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
