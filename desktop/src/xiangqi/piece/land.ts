import type { BoardView } from '../boardView'
import { inBounds, type Square } from '../coord'
import type { Side } from '../side'

/** 落点在棋盘内，并且不是己方棋子。 */
export function canLand(board: BoardView, side: Side, to: Square): boolean {
  if (!inBounds(to)) {
    return false
  }
  const target = board.at(to)
  return target === null || target.side !== side
}
