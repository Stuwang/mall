import type { BoardView } from '../boardView'
import type { Square } from '../coord'
import type { Side } from '../side'

export type PieceKind = 'king' | 'advisor' | 'elephant' | 'horse' | 'chariot' | 'cannon' | 'pawn'

/** 局面键里用的短码。只用于三次重复，不出现在界面上。 */
export const KIND_CODE: Record<PieceKind, string> = {
  king: 'K',
  advisor: 'A',
  elephant: 'E',
  horse: 'H',
  chariot: 'R',
  cannon: 'C',
  pawn: 'P',
}

/**
 * 一种棋子。子类只回答「从这一格能落到哪」，不判断将军。
 * 棋子本身不可变。
 */
export abstract class Piece {
  readonly side: Side
  readonly kind: PieceKind

  constructor(side: Side, kind: PieceKind) {
    this.side = side
    this.kind = kind
  }

  /** 伪合法落点：走法正确，但还没看走完会不会被将军。 */
  abstract destinations(board: BoardView, from: Square): Square[]

  abstract label(): string
}

export function pieceLabel(piece: Piece): string {
  return piece.label()
}
