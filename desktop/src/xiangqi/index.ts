export { FILES, RANKS, getPiece, pieceLabel } from './board'
export { chooseAiMove, evaluate } from './ai'
export { applyMove, createInitialGame, isInCheck, legalMoves, legalMovesFrom } from './rules'
export type {
  Board,
  Cell,
  GameResult,
  GameState,
  Move,
  Piece,
  PieceKind,
  Side,
  Square,
} from './types'
export { opposite, sameSquare, squareKey } from './types'
