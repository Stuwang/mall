export type Color = 'red' | 'yellow' | 'blue' | 'green'

export type PlayerMode = 2 | 4

/** 桌面端约定：人类执红，其余颜色由机器人走。规则本身不区分。 */
export const HUMAN_COLOR: Color = 'red'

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

export function colorLabel(color: Color): string {
  switch (color) {
    case 'red':
      return '红方'
    case 'yellow':
      return '黄方'
    case 'blue':
      return '蓝方'
    case 'green':
      return '绿方'
  }
}

export function nextColor(colors: readonly Color[], turn: Color): Color {
  const index = colors.indexOf(turn)
  return colors[(index + 1) % colors.length]
}
