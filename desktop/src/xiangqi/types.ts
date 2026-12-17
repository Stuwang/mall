export type Side = 'red' | 'black'

export type PieceKind = 'king' | 'advisor' | 'elephant' | 'horse' | 'chariot' | 'cannon' | 'pawn'

export interface Piece {
  side: Side
  kind: PieceKind
}

/** file 0–8 左→右；rank 0–9 红底→黑底 */
export interface Square {
  file: number
  rank: number
}

export interface Move {
  from: Square
  to: Square
}

export type Cell = Piece | null

/** board[rank][file] */
export type Board = Cell[][]

export type GameResult = 'playing' | 'checkmate' | 'stalemate' | 'draw'

export interface GameState {
  board: Board
  sideToMove: Side
  moves: Move[]
  /** 含行棋方的局面键出现次数，用于三次重复和棋 */
  positionCounts: Record<string, number>
  result: GameResult
  /** 当前行棋方是否被将军（对局进行中才有意义） */
  inCheck: boolean
  /** 胜方；和棋或进行中为 null */
  winner: Side | null
}

export function opposite(side: Side): Side {
  return side === 'red' ? 'black' : 'red'
}

export function squareKey(sq: Square): string {
  return `${sq.file},${sq.rank}`
}

export function sameSquare(a: Square, b: Square): boolean {
  return a.file === b.file && a.rank === b.rank
}
