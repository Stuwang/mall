import { isFinished, isInYard } from './board'
import {
  applyMove,
  destinationProgress,
  findPlane,
  legalPlaneIds,
  moveCaptures,
  rollDice,
} from './rules'
import type { FlyingGame } from './types'

function scoreMove(game: FlyingGame, key: number): number {
  const plane = findPlane(game, key)
  if (!plane || game.dice === null) {
    return -999
  }
  const dest = destinationProgress(plane.progress, game.dice)
  if (dest === null) {
    return -999
  }

  let score = dest
  if (moveCaptures(game, key)) {
    score += 500
  }
  if (isFinished(dest)) {
    score += 400
  }
  if (isInYard(plane.progress) && dest === 0) {
    score += 200
  }
  if (dest >= 51) {
    score += 120
  }
  score += Math.random() * 8
  return score
}

export function chooseAiPlane(game: FlyingGame): number | null {
  const ids = legalPlaneIds(game)
  if (ids.length === 0) {
    return null
  }
  let best = ids[0]
  let bestScore = -Infinity
  for (const id of ids) {
    const s = scoreMove(game, id)
    if (s > bestScore) {
      bestScore = s
      best = id
    }
  }
  return best
}

/** 当前行棋方（非红）走一步：掷骰或选机 */
export function playAiStep(game: FlyingGame): FlyingGame {
  if (game.winner || game.turn === 'red') {
    return game
  }
  if (game.phase === 'rolling') {
    return rollDice(game)
  }
  if (game.phase === 'moving') {
    const key = chooseAiPlane(game)
    if (key === null) {
      return game
    }
    return applyMove(game, key)
  }
  return game
}

export function isAiTurn(game: FlyingGame): boolean {
  return !game.winner && game.turn !== 'red'
}
