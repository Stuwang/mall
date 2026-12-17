import { planeKey } from './plane'
import { FINISHED, YARD } from './progress'
import { FlyingGame } from './game'

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) {
    throw new Error(message)
  }
}

const red0 = planeKey({ color: 'red', id: 0 })
const red1 = planeKey({ color: 'red', id: 1 })
const red3 = planeKey({ color: 'red', id: 3 })
const blue0 = planeKey({ color: 'blue', id: 0 })

function runRuleSamples(): void {
  {
    const stuck = FlyingGame.start(2).roll(5)
    assert(stuck.phase === 'rolling', '没有 6 点时不能起飞')
    assert(stuck.turn === 'blue', '不能走时应换下家')
    assert(stuck.dice === null, '不能走时不应留下点数')
  }

  {
    const flying = FlyingGame.start(2).roll(6)
    assert(flying.phase === 'moving', '6 点应进入走子')
    assert(flying.legalPlaneIds().length === 4, '四架都在机场，6 点都能起飞')
    const moved = flying.move(red0)
    assert(moved.planeByKey(red0)?.progress === 0, '起飞后应停在起飞格')
    assert(moved.turn === 'red', '掷到 6 走完后还是本方')
    assert(moved.phase === 'rolling', '额外回合从掷骰开始')
  }

  {
    const landed = FlyingGame.start(2).withPlane('red', 0, 54).roll(2).move(red0)
    assert(landed.planeByKey(red0)?.progress === FINISHED, '点数刚好时应到达')
    assert(landed.turn === 'blue', '非 6 点走完应换人')

    const overshot = FlyingGame.start(2).withPlane('red', 0, 54).roll(3)
    assert(overshot.phase === 'rolling', '超过终点不能走')
    assert(overshot.turn === 'blue', '不能走且不是 6 点应换人')
    assert(overshot.planeByKey(red0)?.progress === 54, '走不成时位置不变')
  }

  {
    // 红 progress 0 的全局格是 0。骰 3 落到 progress 3，全局格 3。
    // 蓝起飞格是 26，progress 29 的全局格也是 3。
    const game = FlyingGame.start(2)
      .withPlane('red', 0, 0)
      .withPlane('blue', 0, 29)
      .roll(3)
      .move(red0)
    assert(game.planeByKey(blue0)?.progress === YARD, '落到对方同一格应送回机场')
    assert(game.planeByKey(red0)?.progress === 3, '吃子后停在落点')
  }

  {
    const game = FlyingGame.start(2)
      .withPlane('red', 0, 0)
      .withPlane('red', 1, 3)
      .roll(3)
      .move(red0)
    assert(game.planeByKey(red1)?.progress === 3, '己方叠子不吃')
    assert(game.planeByKey(red0)?.progress === 3, '可以和己方停在同一格')
  }

  {
    // 红 progress 0，蓝 progress 27 的全局格是 1。骰 2 会飞过它，落到 progress 2。
    const game = FlyingGame.start(2)
      .withPlane('red', 0, 0)
      .withPlane('blue', 0, 27)
      .roll(2)
      .move(red0)
    assert(game.planeByKey(blue0)?.progress === 27, '飞过对方不吃，只吃落点')
  }

  {
    const game = FlyingGame.start(2)
      .withPlane('red', 0, 50)
      .withPlane('blue', 0, 24)
      .roll(1)
      .move(red0)
    assert(game.planeByKey(red0)?.progress === 51, '主航线最后一格再走一步进入冲刺')
    assert(game.planeByKey(blue0)?.progress === 24, '进入冲刺不吃子')
  }

  {
    let game = FlyingGame.start(2)
    for (let id = 0; id < 3; id++) {
      game = game.withPlane('red', id, FINISHED)
    }
    game = game.withPlane('red', 3, 55).roll(1).move(red3)
    assert(game.winner === 'red', '四架都到达应获胜')
    assert(game.phase === 'finished', '获胜后对局结束')
  }
}

runRuleSamples()
console.log('flying rule samples passed')
