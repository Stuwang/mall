import type { Square } from './coord'
import type { Piece } from './piece/piece'

/**
 * 棋子生成走法时只问「这一格是什么」。
 * 单独抽出这个接口，是为了让 piece 不必反向引用 Board 类。
 */
export interface BoardView {
  at(sq: Square): Piece | null
}
