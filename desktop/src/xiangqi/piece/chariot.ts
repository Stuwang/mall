import type { BoardView } from '../boardView'
import { inBounds, ORTHOGONAL, type Square } from '../coord'
import type { Side } from '../side'
import { Piece } from './piece'

/** 车：直线走到碰子为止。空格可停，第一颗对方子可吃。 */
export class Chariot extends Piece {
  constructor(side: Side) {
    super(side, 'chariot')
  }

  label(): string {
    return '车'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const [df, dr] of ORTHOGONAL) {
      let file = from.file + df
      let rank = from.rank + dr
      while (inBounds({ file, rank })) {
        const target = board.at({ file, rank })
        if (!target) {
          out.push({ file, rank })
        } else {
          if (target.side !== this.side) {
            out.push({ file, rank })
          }
          break
        }
        file += df
        rank += dr
      }
    }
    return out
  }
}
