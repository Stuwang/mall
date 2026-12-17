import { cloneBoard, createInitialBoard, findKing, getPiece, positionKey, setPiece } from './board'
import { generatePseudoMoves, generatePseudoMovesFrom } from './moves'
import type { Board, GameState, Move, Side, Square } from './types'
import { opposite, sameSquare } from './types'

function applyOnBoard(board: Board, move: Move): Board {
  const next = cloneBoard(board)
  const piece = getPiece(next, move.from)
  setPiece(next, move.from, null)
  setPiece(next, move.to, piece)
  return next
}

/** 将帅是否在同一直线且中间无子（对脸） */
export function kingsFaceEachOther(board: Board): boolean {
  const red = findKing(board, 'red')
  const black = findKing(board, 'black')
  if (!red || !black || red.file !== black.file) {
    return false
  }
  const lo = Math.min(red.rank, black.rank)
  const hi = Math.max(red.rank, black.rank)
  for (let rank = lo + 1; rank < hi; rank++) {
    if (board[rank][red.file]) {
      return false
    }
  }
  return true
}

/** side 的将/帅是否被对方攻击 */
export function isInCheck(board: Board, side: Side): boolean {
  const king = findKing(board, side)
  if (!king) {
    return true
  }
  if (kingsFaceEachOther(board)) {
    return true
  }
  const attacks = generatePseudoMoves(board, opposite(side))
  return attacks.some((move) => sameSquare(move.to, king))
}

function isLegalAfter(board: Board, side: Side, move: Move): boolean {
  const next = applyOnBoard(board, move)
  return !isInCheck(next, side)
}

export function legalMoves(game: GameState): Move[] {
  if (game.result !== 'playing') {
    return []
  }
  return generatePseudoMoves(game.board, game.sideToMove).filter((move) =>
    isLegalAfter(game.board, game.sideToMove, move),
  )
}

export function legalMovesFrom(game: GameState, from: Square): Move[] {
  if (game.result !== 'playing') {
    return []
  }
  const piece = getPiece(game.board, from)
  if (!piece || piece.side !== game.sideToMove) {
    return []
  }
  return generatePseudoMovesFrom(game.board, from).filter((move) =>
    isLegalAfter(game.board, game.sideToMove, move),
  )
}

function withOutcome(game: GameState): GameState {
  const side = game.sideToMove
  const inCheck = isInCheck(game.board, side)
  const moves = generatePseudoMoves(game.board, side).filter((move) =>
    isLegalAfter(game.board, side, move),
  )

  if (moves.length === 0) {
    return {
      ...game,
      inCheck,
      result: inCheck ? 'checkmate' : 'stalemate',
      winner: opposite(side),
    }
  }

  const key = positionKey(game.board, game.sideToMove)
  const count = game.positionCounts[key] ?? 0
  if (count >= 3) {
    return {
      ...game,
      inCheck,
      result: 'draw',
      winner: null,
    }
  }

  return {
    ...game,
    inCheck,
    result: 'playing',
    winner: null,
  }
}

export function createInitialGame(): GameState {
  const board = createInitialBoard()
  const sideToMove: Side = 'red'
  const key = positionKey(board, sideToMove)
  return withOutcome({
    board,
    sideToMove,
    moves: [],
    positionCounts: { [key]: 1 },
    result: 'playing',
    inCheck: false,
    winner: null,
  })
}

export function applyMove(game: GameState, move: Move): GameState {
  if (game.result !== 'playing') {
    throw new Error('game already finished')
  }

  const legal = legalMoves(game)
  const ok = legal.some((m) => sameSquare(m.from, move.from) && sameSquare(m.to, move.to))
  if (!ok) {
    throw new Error('illegal move')
  }

  const board = applyOnBoard(game.board, move)
  const sideToMove = opposite(game.sideToMove)
  const key = positionKey(board, sideToMove)
  const positionCounts = { ...game.positionCounts }
  positionCounts[key] = (positionCounts[key] ?? 0) + 1

  return withOutcome({
    board,
    sideToMove,
    moves: [...game.moves, move],
    positionCounts,
    result: 'playing',
    inCheck: false,
    winner: null,
  })
}

/** AI / 搜索用：不做着法合法性再校验（调用方保证来自 legalMoves） */
export function applyMoveUnchecked(game: GameState, move: Move): GameState {
  const board = applyOnBoard(game.board, move)
  const sideToMove = opposite(game.sideToMove)
  const key = positionKey(board, sideToMove)
  const positionCounts = { ...game.positionCounts }
  positionCounts[key] = (positionCounts[key] ?? 0) + 1

  return withOutcome({
    board,
    sideToMove,
    moves: [...game.moves, move],
    positionCounts,
    result: 'playing',
    inCheck: false,
    winner: null,
  })
}
