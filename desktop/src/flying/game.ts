import { nextColor, type Color, type PlayerMode, COLORS_BY_MODE } from './color'
import { Plane } from './plane'
import { destination, isFinished, isOnMainTrack, YARD, type PieceCount } from './progress'
import { toGlobalCell } from './track'

export type Phase = 'rolling' | 'moving' | 'finished'

export interface MovePreview {
  from: number
  to: number
  capturedKeys: number[]
}

interface GameFields {
  mode: PlayerMode
  pieceCount: PieceCount
  colors: readonly Color[]
  planes: readonly Plane[]
  turn: Color
  phase: Phase
  dice: number | null
  lastDice: number | null
  winner: Color | null
}

/**
 * 一盘飞行棋。roll / move 返回新对局。
 * 回合和吃子规则在这个类里，航程数字的含义在 progress.ts。详见 LOGIC.md。
 */
export class FlyingGame {
  readonly mode: PlayerMode
  readonly pieceCount: PieceCount
  readonly colors: readonly Color[]
  readonly planes: readonly Plane[]
  readonly turn: Color
  readonly phase: Phase
  readonly dice: number | null
  readonly lastDice: number | null
  readonly winner: Color | null

  private constructor(fields: GameFields) {
    this.mode = fields.mode
    this.pieceCount = fields.pieceCount
    this.colors = fields.colors
    this.planes = fields.planes
    this.turn = fields.turn
    this.phase = fields.phase
    this.dice = fields.dice
    this.lastDice = fields.lastDice
    this.winner = fields.winner
  }

  static start(mode: PlayerMode = 2, pieceCount: PieceCount = 4): FlyingGame {
    const colors = [...COLORS_BY_MODE[mode]]
    const planes: Plane[] = []
    for (const color of colors) {
      for (let id = 0; id < pieceCount; id++) {
        planes.push(new Plane(id, color, YARD))
      }
    }
    return new FlyingGame({
      mode,
      pieceCount,
      colors,
      planes,
      turn: 'red',
      phase: 'rolling',
      dice: null,
      lastDice: null,
      winner: null,
    })
  }

  /** 只改某一架的航程，不走规则。测试摆局面用。 */
  withPlane(color: Color, id: number, progress: number): FlyingGame {
    const planes = this.planes.map((plane) =>
      plane.color === color && plane.id === id ? plane.at(progress) : plane,
    )
    return this.next({ planes })
  }

  planeByKey(key: number): Plane | undefined {
    return this.planes.find((plane) => plane.key === key)
  }

  /** 当前行棋方、当前点数下可以走的飞机。 */
  legalPlaneIds(): number[] {
    if (this.phase !== 'moving' || this.dice === null || this.winner) {
      return []
    }
    const dice = this.dice
    return this.planes
      .filter((plane) => plane.color === this.turn && destination(plane.progress, dice) !== null)
      .map((plane) => plane.key)
  }

  /**
   * 掷骰。不传 value 时随机 1–6。
   * 没有任何飞机可走：点数是 6 则本方再掷，否则换下家。
   */
  roll(value?: number): FlyingGame {
    if (this.phase !== 'rolling' || this.winner) {
      throw new Error('现在不能掷骰')
    }
    const dice = value ?? 1 + Math.floor(Math.random() * 6)
    const rolled = this.next({ dice, lastDice: dice, phase: 'moving' })
    if (rolled.legalPlaneIds().length > 0) {
      return rolled
    }
    return rolled.handOff()
  }

  /** 走 key 这架飞机。不合法时抛错。 */
  move(key: number): FlyingGame {
    if (!this.legalPlaneIds().includes(key) || this.dice === null) {
      throw new Error('不能走这架飞机')
    }
    const plane = this.planeByKey(key)
    if (!plane) {
      throw new Error('不能走这架飞机')
    }
    const dest = destination(plane.progress, this.dice)
    if (dest === null) {
      throw new Error('不能走这架飞机')
    }

    const captured = new Set(this.capturedAt(plane.color, dest).map((item) => item.key))
    const planes = this.planes.map((item) => {
      if (captured.has(item.key)) {
        return item.at(YARD)
      }
      if (item.key === plane.key) {
        return item.at(dest)
      }
      return item
    })
    const arrived = planes.filter(
      (item) => item.color === plane.color && isFinished(item.progress),
    ).length
    const won = arrived === this.pieceCount

    return this.next({
      planes,
      dice: null,
      winner: won ? plane.color : null,
    }).handOff()
  }

  /** 落点和会被送回机场的飞机。不改变对局，给动画预览用。 */
  preview(key: number): MovePreview | null {
    if (this.dice === null) {
      return null
    }
    const plane = this.planeByKey(key)
    if (!plane) {
      return null
    }
    const to = destination(plane.progress, this.dice)
    if (to === null) {
      return null
    }
    return {
      from: plane.progress,
      to,
      capturedKeys: this.capturedAt(plane.color, to).map((item) => item.key),
    }
  }

  /**
   * 落到主航线同一格上的对方飞机。
   * 冲刺道和终点不吃子；己方叠在一起也不吃。
   */
  private capturedAt(color: Color, progress: number): Plane[] {
    if (!isOnMainTrack(progress)) {
      return []
    }
    const cell = toGlobalCell(color, progress)
    if (cell === null) {
      return []
    }
    return this.planes.filter((plane) => {
      if (plane.color === color || !isOnMainTrack(plane.progress)) {
        return false
      }
      return toGlobalCell(plane.color, plane.progress) === cell
    })
  }

  /** 点数是 6：本方继续掷。否则换下一家。已经分出胜负则结束。 */
  private handOff(): FlyingGame {
    if (this.winner) {
      return this.next({ phase: 'finished', dice: null })
    }
    if (this.lastDice === 6) {
      return this.next({ phase: 'rolling', dice: null })
    }
    return this.next({
      phase: 'rolling',
      dice: null,
      turn: nextColor(this.colors, this.turn),
    })
  }

  private next(patch: Partial<GameFields>): FlyingGame {
    return new FlyingGame({
      mode: this.mode,
      pieceCount: this.pieceCount,
      colors: this.colors,
      planes: this.planes,
      turn: this.turn,
      phase: this.phase,
      dice: this.dice,
      lastDice: this.lastDice,
      winner: this.winner,
      ...patch,
    })
  }
}
