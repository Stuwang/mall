import { hasCrossedRiver } from './coord'
import type { XiangqiGame } from './game'
import type { Move } from './move'
import type { Piece, PieceKind } from './piece'
import type { Side } from './side'

const PIECE_VALUE: Record<PieceKind, number> = {
  king: 10000,
  chariot: 900,
  cannon: 450,
  horse: 400,
  elephant: 200,
  advisor: 200,
  pawn: 100,
}

/** 过河兵/卒的额外分。 */
const CROSSED_PAWN_BONUS = 80

const MATE_SCORE = 50000
const CHECK_PENALTY = 35

/**
 * 黑方（或指定一方）的应着。
 * 评估始终是红方视角：正分对红有利。不负责规则。
 */
export class XiangqiAi {
  readonly depth: number

  constructor(depth = 3) {
    this.depth = depth
  }

  choose(game: XiangqiGame, side: Side = 'black'): Move | null {
    if (game.result !== 'playing' || game.sideToMove !== side) {
      return null
    }
    const moves = orderedMoves(game)
    if (moves.length === 0) {
      return null
    }

    const maximizing = side === 'red'
    let bestMove = moves[0]
    let bestScore = maximizing ? -Infinity : Infinity
    for (const move of moves) {
      const next = game.playUnchecked(move)
      const score = alphabeta(next, this.depth - 1, -Infinity, Infinity, !maximizing)
      const better = maximizing ? score > bestScore : score < bestScore
      if (better) {
        bestScore = score
        bestMove = move
      }
    }
    return bestMove
  }

  /** 红方视角。将死/困毙按胜负给极值，和棋为 0。 */
  evaluate(game: XiangqiGame): number {
    return scorePosition(game)
  }
}

/** 红方视角。将死/困毙按胜负给极值，和棋为 0。 */
function scorePosition(game: XiangqiGame): number {
  if (game.result === 'checkmate' || game.result === 'stalemate') {
    if (game.winner === 'red') {
      return MATE_SCORE
    }
    if (game.winner === 'black') {
      return -MATE_SCORE
    }
    return 0
  }
  if (game.result === 'draw') {
    return 0
  }

  let score = 0
  for (const item of game.board.pieces()) {
    const material = PIECE_VALUE[item.piece.kind]
    const value = material + positionBonus(item.piece, item.at.file, item.at.rank)
    score += item.piece.side === 'red' ? value : -value
  }
  if (game.inCheck) {
    score += game.sideToMove === 'red' ? -CHECK_PENALTY : CHECK_PENALTY
  }
  return score
}

function positionBonus(piece: Piece, file: number, rank: number): number {
  const center = 4 - Math.abs(file - 4)
  let score = center * 2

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

function orderedMoves(game: XiangqiGame): Move[] {
  return game.legalMoves().sort((a, b) => captureValue(game, b) - captureValue(game, a))
}

function captureValue(game: XiangqiGame, move: Move): number {
  const captured = game.board.at(move.to)
  if (!captured) {
    return 0
  }
  return PIECE_VALUE[captured.kind]
}

function alphabeta(
  game: XiangqiGame,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  if (depth === 0 || game.result !== 'playing') {
    return scorePosition(game)
  }
  const moves = orderedMoves(game)
  if (moves.length === 0) {
    return scorePosition(game)
  }

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      const value = alphabeta(game.playUnchecked(move), depth - 1, alpha, beta, false)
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
    const value = alphabeta(game.playUnchecked(move), depth - 1, alpha, beta, true)
    best = Math.min(best, value)
    beta = Math.min(beta, value)
    if (beta <= alpha) {
      break
    }
  }
  return best
}
