import { HUMAN_COLOR } from './color'
import type { FlyingGame } from './game'
import { destination, HOME_START, isFinished, isInYard } from './progress'

/**
 * 机器人选哪一架飞机。
 * 优先级：吃子 > 到达 > 起飞 > 进入冲刺 > 航程更远。相同分数时随机一点，避免每次都走同一架。
 */
export class FlyingAi {
  choose(game: FlyingGame): number | null {
    const ids = game.legalPlaneIds()
    if (ids.length === 0) {
      return null
    }
    let best = ids[0]
    let bestScore = -Infinity
    for (const id of ids) {
      const score = this.score(game, id)
      if (score > bestScore) {
        bestScore = score
        best = id
      }
    }
    return best
  }

  /** 还没分出胜负，且轮到的不是人类。 */
  isMyTurn(game: FlyingGame): boolean {
    return game.winner === null && game.turn !== HUMAN_COLOR
  }

  private score(game: FlyingGame, key: number): number {
    const plane = game.planeByKey(key)
    if (!plane || game.dice === null) {
      return -999
    }
    const dest = destination(plane.progress, game.dice)
    if (dest === null) {
      return -999
    }

    let score = dest
    const preview = game.preview(key)
    if (preview && preview.capturedKeys.length > 0) {
      score += 500
    }
    if (isFinished(dest)) {
      score += 400
    }
    if (isInYard(plane.progress) && dest === 0) {
      score += 200
    }
    if (dest >= HOME_START) {
      score += 120
    }
    score += Math.random() * 8
    return score
  }
}
