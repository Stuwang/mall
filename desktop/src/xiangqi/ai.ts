import { getPiece, hasCrossedRiver } from './board'
import { applyMoveUnchecked, legalMoves } from './rules'
import type { GameState, Move, Piece, PieceKind, Side } from './types'

const PIECE_VALUE: Record<PieceKind, number> = {
  king: 10000,
  chariot: 900,
  cannon: 450,
  horse: 400,
  elephant: 200,
  advisor: 200,
  pawn: 100,
}

/** 过河兵/卒额外分 */
const CROSSED_PAWN_BONUS = 80

/** 简单位置分：中线与过河倾向 */
function positionBonus(piece: Piece, file: number, rank: number): number {
  let score = 0
  const center = 4 - Math.abs(file - 4)
  score += center * 2

  if (piece.kind === 'pawn') {
    if (hasCrossedRiver(piece.side, rank)) {
      score += CROSSED_PAWN_BONUS
    }
    score += piece.side === 'red' ? rank * 4 : (9 - rank) * 4
  }

  if (piece.kind === 'horse' || piece.kind === 'cannon') {
    score += piece.side === 'red' ? rank * 2 : (9 - rank) * 2
  }

  return score
}

/** 红方视角评估 */
export function evaluate(game: GameState): number {
  if (game.result === 'checkmate' || game.result === 'stalemate') {
    return game.winner === 'red' ? 50000 : game.winner === 'black' ? -50000 : 0
  }
  if (game.result === 'draw') {
    return 0
  }

  let score = 0
  for (let rank = 0; rank < 10; rank++) {
    for (let file = 0; file < 9; file++) {
      const piece = game.board[rank][file]
      if (!piece) {
        continue
      }
      const value = PIECE_VALUE[piece.kind] + positionBonus(piece, file, rank)
      score += piece.side === 'red' ? value : -value
    }
  }

  if (game.inCheck) {
    score += game.sideToMove === 'red' ? -35 : 35
  }

  return score
}

function moveOrderKey(game: GameState, move: Move): number {
  const captured = getPiece(game.board, move.to)
  if (!captured) {
    return 0
  }
  return PIECE_VALUE[captured.kind]
}

function orderedMoves(game: GameState): Move[] {
  return legalMoves(game).sort((a, b) => moveOrderKey(game, b) - moveOrderKey(game, a))
}

function alphabeta(
  game: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  if (depth === 0 || game.result !== 'playing') {
    return evaluate(game)
  }

  const moves = orderedMoves(game)
  if (moves.length === 0) {
    return evaluate(game)
  }

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      const next = applyMoveUnchecked(game, move)
      const value = alphabeta(next, depth - 1, alpha, beta, false)
      best = Math.max(best, value)
      alpha = Math.max(alpha, value)
      if (beta <= alpha) {
        break
      }
    }
    return best
  }

  let best = Infinity
  for (const move of moves) {
    const next = applyMoveUnchecked(game, move)
    const value = alphabeta(next, depth - 1, alpha, beta, true)
    best = Math.min(best, value)
    beta = Math.min(beta, value)
    if (beta <= alpha) {
      break
    }
  }
  return best
}

const SEARCH_DEPTH = 3

/** 为当前行棋方选着；黑方取评估最小（红方视角） */
export function chooseAiMove(game: GameState, forSide: Side = 'black'): Move | null {
  if (game.result !== 'playing' || game.sideToMove !== forSide) {
    return null
  }

  const moves = orderedMoves(game)
  if (moves.length === 0) {
    return null
  }

  const maximizing = forSide === 'red'
  let bestMove = moves[0]
  let bestScore = maximizing ? -Infinity : Infinity

  for (const move of moves) {
    const next = applyMoveUnchecked(game, move)
    const score = alphabeta(next, SEARCH_DEPTH - 1, -Infinity, Infinity, !maximizing)
    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}
