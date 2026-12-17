import { getPiece, hasCrossedRiver, inBounds, isInPalace } from './board'
import type { Board, Move, Piece, Side, Square } from './types'

const ORTHO: Array<[number, number]> = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
]

const DIAG: Array<[number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

/** 马：先腿后目标 */
const HORSE_STEPS: Array<{ leg: [number, number]; dest: [number, number] }> = [
  { leg: [0, 1], dest: [-1, 2] },
  { leg: [0, 1], dest: [1, 2] },
  { leg: [0, -1], dest: [-1, -2] },
  { leg: [0, -1], dest: [1, -2] },
  { leg: [1, 0], dest: [2, -1] },
  { leg: [1, 0], dest: [2, 1] },
  { leg: [-1, 0], dest: [-2, -1] },
  { leg: [-1, 0], dest: [-2, 1] },
]

/** 象：眼 + 目标 */
const ELEPHANT_STEPS: Array<{ eye: [number, number]; dest: [number, number] }> = [
  { eye: [1, 1], dest: [2, 2] },
  { eye: [1, -1], dest: [2, -2] },
  { eye: [-1, 1], dest: [-2, 2] },
  { eye: [-1, -1], dest: [-2, -2] },
]

function canOccupy(board: Board, side: Side, to: Square): boolean {
  const target = getPiece(board, to)
  return !target || target.side !== side
}

function pushIfValid(board: Board, side: Side, from: Square, to: Square, out: Move[]): void {
  if (!inBounds(to.file, to.rank)) {
    return
  }
  if (!canOccupy(board, side, to)) {
    return
  }
  out.push({ from, to })
}

function generateKing(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const [df, dr] of ORTHO) {
    const to = { file: from.file + df, rank: from.rank + dr }
    if (!isInPalace(side, to)) {
      continue
    }
    pushIfValid(board, side, from, to, out)
  }
}

function generateAdvisor(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const [df, dr] of DIAG) {
    const to = { file: from.file + df, rank: from.rank + dr }
    if (!isInPalace(side, to)) {
      continue
    }
    pushIfValid(board, side, from, to, out)
  }
}

function generateElephant(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const step of ELEPHANT_STEPS) {
    const eye = { file: from.file + step.eye[0], rank: from.rank + step.eye[1] }
    const to = { file: from.file + step.dest[0], rank: from.rank + step.dest[1] }
    if (!inBounds(to.file, to.rank)) {
      continue
    }
    // 相/象不过河
    if (side === 'red' && to.rank > 4) {
      continue
    }
    if (side === 'black' && to.rank < 5) {
      continue
    }
    if (getPiece(board, eye)) {
      continue
    }
    pushIfValid(board, side, from, to, out)
  }
}

function generateHorse(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const step of HORSE_STEPS) {
    const leg = { file: from.file + step.leg[0], rank: from.rank + step.leg[1] }
    if (getPiece(board, leg)) {
      continue
    }
    const to = { file: from.file + step.dest[0], rank: from.rank + step.dest[1] }
    pushIfValid(board, side, from, to, out)
  }
}

function generateChariot(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const [df, dr] of ORTHO) {
    let file = from.file + df
    let rank = from.rank + dr
    while (inBounds(file, rank)) {
      const target = getPiece(board, { file, rank })
      if (!target) {
        out.push({ from, to: { file, rank } })
      } else {
        if (target.side !== side) {
          out.push({ from, to: { file, rank } })
        }
        break
      }
      file += df
      rank += dr
    }
  }
}

function generateCannon(board: Board, from: Square, side: Side, out: Move[]): void {
  for (const [df, dr] of ORTHO) {
    let file = from.file + df
    let rank = from.rank + dr
    let jumped = false
    while (inBounds(file, rank)) {
      const target = getPiece(board, { file, rank })
      if (!jumped) {
        if (!target) {
          out.push({ from, to: { file, rank } })
        } else {
          jumped = true
        }
      } else if (target) {
        if (target.side !== side) {
          out.push({ from, to: { file, rank } })
        }
        break
      }
      file += df
      rank += dr
    }
  }
}

function generatePawn(board: Board, from: Square, side: Side, out: Move[]): void {
  const forward = side === 'red' ? 1 : -1
  pushIfValid(board, side, from, { file: from.file, rank: from.rank + forward }, out)

  if (hasCrossedRiver(side, from.rank)) {
    pushIfValid(board, side, from, { file: from.file - 1, rank: from.rank }, out)
    pushIfValid(board, side, from, { file: from.file + 1, rank: from.rank }, out)
  }
}

function generateForPiece(board: Board, from: Square, piece: Piece, out: Move[]): void {
  switch (piece.kind) {
    case 'king':
      generateKing(board, from, piece.side, out)
      break
    case 'advisor':
      generateAdvisor(board, from, piece.side, out)
      break
    case 'elephant':
      generateElephant(board, from, piece.side, out)
      break
    case 'horse':
      generateHorse(board, from, piece.side, out)
      break
    case 'chariot':
      generateChariot(board, from, piece.side, out)
      break
    case 'cannon':
      generateCannon(board, from, piece.side, out)
      break
    case 'pawn':
      generatePawn(board, from, piece.side, out)
      break
  }
}

/** 伪合法着法（未过滤送将 / 对脸） */
export function generatePseudoMoves(board: Board, side: Side): Move[] {
  const out: Move[] = []
  for (let rank = 0; rank < 10; rank++) {
    for (let file = 0; file < 9; file++) {
      const piece = board[rank][file]
      if (!piece || piece.side !== side) {
        continue
      }
      generateForPiece(board, { file, rank }, piece, out)
    }
  }
  return out
}

export function generatePseudoMovesFrom(board: Board, from: Square): Move[] {
  const piece = getPiece(board, from)
  if (!piece) {
    return []
  }
  const out: Move[] = []
  generateForPiece(board, from, piece, out)
  return out
}
