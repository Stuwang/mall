import type { Board, Cell, Piece, PieceKind, Side, Square } from './types'

export const FILES = 9
export const RANKS = 10

export function inBounds(file: number, rank: number): boolean {
  return file >= 0 && file < FILES && rank >= 0 && rank < RANKS
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
}

export function emptyBoard(): Board {
  return Array.from({ length: RANKS }, () => Array.from({ length: FILES }, () => null))
}

export function getPiece(board: Board, sq: Square): Cell {
  if (!inBounds(sq.file, sq.rank)) {
    return null
  }
  return board[sq.rank][sq.file]
}

export function setPiece(board: Board, sq: Square, piece: Cell): void {
  board[sq.rank][sq.file] = piece
}

export function findKing(board: Board, side: Side): Square | null {
  for (let rank = 0; rank < RANKS; rank++) {
    for (let file = 0; file < FILES; file++) {
      const cell = board[rank][file]
      if (cell && cell.side === side && cell.kind === 'king') {
        return { file, rank }
      }
    }
  }
  return null
}

function place(board: Board, file: number, rank: number, side: Side, kind: PieceKind): void {
  board[rank][file] = { side, kind }
}

/** 标准开局摆法 */
export function createInitialBoard(): Board {
  const board = emptyBoard()

  const back: PieceKind[] = [
    'chariot',
    'horse',
    'elephant',
    'advisor',
    'king',
    'advisor',
    'elephant',
    'horse',
    'chariot',
  ]

  for (let file = 0; file < FILES; file++) {
    place(board, file, 0, 'red', back[file])
    place(board, file, 9, 'black', back[file])
  }

  place(board, 1, 2, 'red', 'cannon')
  place(board, 7, 2, 'red', 'cannon')
  place(board, 1, 7, 'black', 'cannon')
  place(board, 7, 7, 'black', 'cannon')

  for (const file of [0, 2, 4, 6, 8]) {
    place(board, file, 3, 'red', 'pawn')
    place(board, file, 6, 'black', 'pawn')
  }

  return board
}

export function isInPalace(side: Side, sq: Square): boolean {
  if (sq.file < 3 || sq.file > 5) {
    return false
  }
  if (side === 'red') {
    return sq.rank >= 0 && sq.rank <= 2
  }
  return sq.rank >= 7 && sq.rank <= 9
}

/** 红未过河 rank<=4；黑未过河 rank>=5 */
export function hasCrossedRiver(side: Side, rank: number): boolean {
  return side === 'red' ? rank >= 5 : rank <= 4
}

export function pieceLabel(piece: Piece): string {
  const red: Record<PieceKind, string> = {
    king: '帅',
    advisor: '仕',
    elephant: '相',
    horse: '马',
    chariot: '车',
    cannon: '炮',
    pawn: '兵',
  }
  const black: Record<PieceKind, string> = {
    king: '将',
    advisor: '士',
    elephant: '象',
    horse: '马',
    chariot: '车',
    cannon: '炮',
    pawn: '卒',
  }
  return piece.side === 'red' ? red[piece.kind] : black[piece.kind]
}

const KIND_CODE: Record<PieceKind, string> = {
  king: 'K',
  advisor: 'A',
  elephant: 'E',
  horse: 'H',
  chariot: 'R',
  cannon: 'C',
  pawn: 'P',
}

/** 局面键：行棋方 + 各格棋子 */
export function positionKey(board: Board, sideToMove: Side): string {
  const parts: string[] = [sideToMove]
  for (let rank = 0; rank < RANKS; rank++) {
    for (let file = 0; file < FILES; file++) {
      const cell = board[rank][file]
      if (cell) {
        parts.push(`${file}${rank}${cell.side[0]}${KIND_CODE[cell.kind]}`)
      }
    }
  }
  return parts.join('|')
}
