import type { BoardView } from '../boardView'
import { inBounds, ORTHOGONAL, type Square } from '../coord'
import type { Side } from '../side'
import { Piece } from './piece'

/**
 * 炮：不翻山时只能走到空格。
 * 越过恰好一个棋子（炮架）之后，只能吃对方的子，不能落在空格上。
 */
export class Cannon extends Piece {
  constructor(side: Side) {
    super(side, 'cannon')
  }

  label(): string {
    return '炮'
  }

  destinations(board: BoardView, from: Square): Square[] {
    const out: Square[] = []
    for (const [df, dr] of ORTHOGONAL) {
      let file = from.file + df
      let rank = from.rank + dr
      let screened = false
      while (inBounds({ file, rank })) {
        const target = board.at({ file, rank })
        if (!screened) {
          if (!target) {
            out.push({ file, rank })
          } else {
            screened = true
          }
        } else if (target) {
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
