export type Color = 'red' | 'yellow' | 'blue' | 'green'

export type PlayerMode = 2 | 4

/** -1 停机坪；0–50 主航线；51–55 冲刺道；56 到达 */
export type Progress = number

export interface Plane {
  id: number
  color: Color
  /** -1 在机场；0..56 在航线上（56 为完成） */
  progress: Progress
}

export type Phase = 'rolling' | 'moving' | 'finished'

export interface FlyingGame {
  mode: PlayerMode
  /** 本局参与颜色，按行棋顺序 */
  colors: Color[]
  planes: Plane[]
  turn: Color
  phase: Phase
  dice: number | null
  lastDice: number | null
  winner: Color | null
}

export const COLOR_ORDER: Color[] = ['red', 'yellow', 'blue', 'green']

export const COLORS_BY_MODE: Record<PlayerMode, Color[]> = {
  2: ['red', 'blue'],
  4: ['red', 'yellow', 'blue', 'green'],
}

export const COLOR_INDEX: Record<Color, number> = {
  red: 0,
  yellow: 1,
  blue: 2,
  green: 3,
}

export function nextColor(game: Pick<FlyingGame, 'colors' | 'turn'>): Color {
  const idx = game.colors.indexOf(game.turn)
  return game.colors[(idx + 1) % game.colors.length]
}
