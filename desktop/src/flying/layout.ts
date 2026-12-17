import type { Color } from './color'
import { HOME_START, isFinished, isInHome, isInYard } from './progress'
import { START_INDEX, toGlobalCell } from './track'

export const BOARD_SIZE = 15

export interface GridPos {
  x: number
  y: number
}

export const COLOR_HEX: Record<Color, string> = {
  red: '#dc2626',
  yellow: '#ca8a04',
  blue: '#2563eb',
  green: '#16a34a',
}

export const COLOR_SOFT: Record<Color, string> = {
  red: 'rgba(220, 38, 38, 0.22)',
  yellow: 'rgba(202, 138, 4, 0.22)',
  blue: 'rgba(37, 99, 235, 0.22)',
  green: 'rgba(22, 163, 74, 0.22)',
}

/**
 * 十字棋盘主航线 52 格，下标就是全局格号。
 * 红方起飞格是第 0 个，顺序必须和 track.ts 的 START_INDEX 一致。
 * 坐标：x 列 0–14，y 行 0–14，向下增大。
 */
export function trackCellCenters(): GridPos[] {
  const cells: GridPos[] = []
  for (let y = 13; y >= 8; y--) cells.push({ x: 6, y })
  for (let x = 5; x >= 0; x--) cells.push({ x, y: 8 })
  cells.push({ x: 0, y: 7 })
  for (let x = 0; x <= 5; x++) cells.push({ x, y: 6 })
  for (let y = 5; y >= 0; y--) cells.push({ x: 6, y })
  cells.push({ x: 7, y: 0 })
  for (let y = 0; y <= 5; y++) cells.push({ x: 8, y })
  for (let x = 9; x <= 14; x++) cells.push({ x, y: 6 })
  cells.push({ x: 14, y: 7 })
  for (let x = 14; x >= 9; x--) cells.push({ x, y: 8 })
  for (let y = 9; y <= 14; y++) cells.push({ x: 8, y })
  cells.push({ x: 7, y: 14 })
  return cells
}

/** 十字走廊上的方格，不含四角基地和中央终点。 */
export function crossCorridorCells(): GridPos[] {
  const set = new Map<string, GridPos>()
  const add = (x: number, y: number) => {
    if (x < 0 || x > 14 || y < 0 || y > 14) {
      return
    }
    const inCorner =
      (x <= 5 && y <= 5) || (x >= 9 && y <= 5) || (x <= 5 && y >= 9) || (x >= 9 && y >= 9)
    if (inCorner) {
      return
    }
    if (x >= 6 && x <= 8 && y >= 6 && y <= 8) {
      return
    }
    set.set(`${x},${y}`, { x, y })
  }
  for (let y = 0; y < 15; y++) {
    for (let x = 6; x <= 8; x++) add(x, y)
  }
  for (let x = 0; x < 15; x++) {
    for (let y = 6; y <= 8; y++) add(x, y)
  }
  return [...set.values()]
}

/** 冲刺道 5 格，对应 progress 51..55。 */
export function homeCellCenters(color: Color): GridPos[] {
  switch (color) {
    case 'red':
      return [
        { x: 7, y: 13 },
        { x: 7, y: 12 },
        { x: 7, y: 11 },
        { x: 7, y: 10 },
        { x: 7, y: 9 },
      ]
    case 'green':
      return [
        { x: 1, y: 7 },
        { x: 2, y: 7 },
        { x: 3, y: 7 },
        { x: 4, y: 7 },
        { x: 5, y: 7 },
      ]
    case 'blue':
      return [
        { x: 7, y: 1 },
        { x: 7, y: 2 },
        { x: 7, y: 3 },
        { x: 7, y: 4 },
        { x: 7, y: 5 },
      ]
    case 'yellow':
      return [
        { x: 13, y: 7 },
        { x: 12, y: 7 },
        { x: 11, y: 7 },
        { x: 10, y: 7 },
        { x: 9, y: 7 },
      ]
  }
}

export function yardArea(color: Color): { x: number; y: number; w: number; h: number } {
  switch (color) {
    case 'red':
      return { x: 0, y: 9, w: 6, h: 6 }
    case 'yellow':
      return { x: 9, y: 9, w: 6, h: 6 }
    case 'blue':
      return { x: 9, y: 0, w: 6, h: 6 }
    case 'green':
      return { x: 0, y: 0, w: 6, h: 6 }
  }
}

export function yardSlots(color: Color): GridPos[] {
  const area = yardArea(color)
  return [
    { x: area.x + 1.5, y: area.y + 1.5 },
    { x: area.x + 4.5, y: area.y + 1.5 },
    { x: area.x + 1.5, y: area.y + 4.5 },
    { x: area.x + 4.5, y: area.y + 4.5 },
  ]
}

/** 骰子放在基地正中，也就是四架起始棋子的中间。 */
export function diceAnchor(color: Color): GridPos {
  const area = yardArea(color)
  return {
    x: area.x + area.w / 2,
    y: area.y + area.h / 2,
  }
}

export function finishCenter(): GridPos {
  return { x: 7, y: 7 }
}

/** 把航程换成棋盘坐标。规则不在这里，只做绘制。 */
export function planeGridPos(color: Color, progress: number, planeId: number): GridPos {
  if (isInYard(progress)) {
    return yardSlots(color)[planeId] ?? yardSlots(color)[0]
  }
  if (isFinished(progress)) {
    const center = finishCenter()
    const ox = ((planeId % 2) - 0.5) * 0.7
    const oy = (Math.floor(planeId / 2) - 0.5) * 0.7
    return { x: center.x + ox, y: center.y + oy }
  }
  if (isInHome(progress)) {
    return homeCellCenters(color)[progress - HOME_START] ?? finishCenter()
  }
  const cell = toGlobalCell(color, progress)
  if (cell !== null) {
    return trackCellCenters()[cell]
  }
  return finishCenter()
}

/** 当前行棋方要高亮的格子：起飞格、冲刺道、本色走廊。 */
export function highlightCellsFor(color: Color): GridPos[] {
  const start = trackCellCenters()[START_INDEX[color]]
  const home = homeCellCenters(color)
  const lane: GridPos[] = []
  switch (color) {
    case 'red':
      for (let y = 9; y <= 14; y++) lane.push({ x: 6, y }, { x: 7, y }, { x: 8, y })
      break
    case 'green':
      for (let x = 0; x <= 5; x++) lane.push({ x, y: 6 }, { x, y: 7 }, { x, y: 8 })
      break
    case 'blue':
      for (let y = 0; y <= 5; y++) lane.push({ x: 6, y }, { x: 7, y }, { x: 8, y })
      break
    case 'yellow':
      for (let x = 9; x <= 14; x++) lane.push({ x, y: 6 }, { x, y: 7 }, { x, y: 8 })
      break
  }
  return [start, ...home, ...lane]
}

/** 同一格多架飞机时扇形排开。 */
export function stackOffset(
  index: number,
  total: number,
): { dx: number; dy: number; scale: number } {
  if (total <= 1) {
    return { dx: 0, dy: 0, scale: 1 }
  }
  const scale = total >= 4 ? 0.58 : total === 3 ? 0.68 : 0.78
  const radius = total >= 3 ? 0.28 : 0.22
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2
  return {
    dx: Math.cos(angle) * radius,
    dy: Math.sin(angle) * radius,
    scale,
  }
}
