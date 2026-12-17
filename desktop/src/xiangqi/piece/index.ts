import type { Side } from '../side'
import { Advisor } from './advisor'
import { Cannon } from './cannon'
import { Chariot } from './chariot'
import { Elephant } from './elephant'
import { Horse } from './horse'
import { King } from './king'
import { Pawn } from './pawn'
import { Piece, type PieceKind } from './piece'

export { pieceLabel, KIND_CODE, Piece, type PieceKind } from './piece'
export { Advisor } from './advisor'
export { Cannon } from './cannon'
export { Chariot } from './chariot'
export { Elephant } from './elephant'
export { Horse } from './horse'
export { King } from './king'
export { Pawn } from './pawn'

export function createPiece(side: Side, kind: PieceKind): Piece {
  switch (kind) {
    case 'king':
      return new King(side)
    case 'advisor':
      return new Advisor(side)
    case 'elephant':
      return new Elephant(side)
    case 'horse':
      return new Horse(side)
    case 'chariot':
      return new Chariot(side)
    case 'cannon':
      return new Cannon(side)
    case 'pawn':
      return new Pawn(side)
  }
}
