import type { Color } from './types'

export const TRACK_LEN = 52
export const TRACK_MAX = 50
export const HOME_START = 51
export const FINISHED = 56
export const PLANES_PER_SIDE = 4
/** 十字棋盘网格边长 */
export const BOARD_SIZE = 15

export interface GridPos {
  x: number
  y: number
}

/** 各方起飞格在主航线环上的下标 */
export const START_INDEX: Record<Color, number> = {
  red: 0,
  green: 13,
  blue: 26,
  yellow: 39,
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

export function isOnMainTrack(progress: number): boolean {
  return progress >= 0 && progress <= TRACK_MAX
}

export function isInHome(progress: number): boolean {
  return progress >= HOME_START && progress < FINISHED
}

export function isFinished(progress: number): boolean {
  return progress >= FINISHED
}

export function isInYard(progress: number): boolean {
  return progress < 0
}

/** 主航线全局格（仅 progress 0..50） */
export function toGlobalCell(color: Color, progress: number): number | null {
  if (!isOnMainTrack(progress)) {
    return null
  }
  return (START_INDEX[color] + progress) % TRACK_LEN
}

/**
 * 十字棋盘主航线 52 格（15×15，红方起飞格起顺时针）。
 * 坐标：x 列 0–14，y 行 0–14（向下增大）。
 */
export function trackCellCenters(): GridPos[] {
  const cells: GridPos[] = []
  // 红起飞：上到交叉口
  for (let y = 13; y >= 8; y--) cells.push({ x: 6, y })
  // 左臂向外
  for (let x = 5; x >= 0; x--) cells.push({ x, y: 8 })
  cells.push({ x: 0, y: 7 })
  // 左臂向内到上臂
  for (let x = 0; x <= 5; x++) cells.push({ x, y: 6 })
  // 上臂向外
  for (let y = 5; y >= 0; y--) cells.push({ x: 6, y })
  cells.push({ x: 7, y: 0 })
  // 上臂另一侧向下
  for (let y = 0; y <= 5; y++) cells.push({ x: 8, y })
  // 右臂向外
  for (let x = 9; x <= 14; x++) cells.push({ x, y: 6 })
  cells.push({ x: 14, y: 7 })
  // 右臂向内
  for (let x = 14; x >= 9; x--) cells.push({ x, y: 8 })
  // 下臂向外
  for (let y = 9; y <= 14; y++) cells.push({ x: 8, y })
  cells.push({ x: 7, y: 14 })
  return cells
}

/** 十字走廊上所有方格（用于绘制） */
export function crossCorridorCells(): GridPos[] {
  const set = new Map<string, GridPos>()
  const add = (x: number, y: number) => {
    if (x < 0 || x > 14 || y < 0 || y > 14) return
    // 角上的 6×6 基地不算走廊
    const inCorner =
      (x <= 5 && y <= 5) || (x >= 9 && y <= 5) || (x <= 5 && y >= 9) || (x >= 9 && y >= 9)
    if (inCorner) return
    if (x >= 6 && x <= 8 && y >= 6 && y <= 8) return // 中央终点区单独画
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

/** 冲刺道 5 格（progress 51..55），再一步到终点 */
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

/** 基地：四角 6×6，用中心点 + 宽高描述 */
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
  const a = yardArea(color)
  return [
    { x: a.x + 1.5, y: a.y + 1.5 },
    { x: a.x + 4.5, y: a.y + 1.5 },
    { x: a.x + 1.5, y: a.y + 4.5 },
    { x: a.x + 4.5, y: a.y + 4.5 },
  ]
}

/** 骰子放在出生地正下方（基地底边外侧） */
export function diceAnchor(color: Color): GridPos {
  const a = yardArea(color)
  return {
    x: a.x + a.w / 2,
    y: a.y + a.h + 0.15,
  }
}

export function finishCenter(): GridPos {
  return { x: 7, y: 7 }
}

/** 从 from 走到 to 的逐步 progress（含终点，不含起点） */
export function progressSteps(from: number, to: number): number[] {
  if (from < 0) {
    return [to]
  }
  const steps: number[] = []
  for (let p = from + 1; p <= to; p++) {
    steps.push(p)
  }
  return steps
}

export function planeGridPos(color: Color, progress: number, planeId: number): GridPos {
  const track = trackCellCenters()
  if (isInYard(progress)) {
    return yardSlots(color)[planeId] ?? yardSlots(color)[0]
  }
  if (isFinished(progress)) {
    const c = finishCenter()
    const ox = ((planeId % 2) - 0.5) * 0.7
    const oy = (Math.floor(planeId / 2) - 0.5) * 0.7
    return { x: c.x + ox, y: c.y + oy }
  }
  if (isInHome(progress)) {
    return homeCellCenters(color)[progress - HOME_START] ?? finishCenter()
  }
  const cell = toGlobalCell(color, progress)
  if (cell !== null) {
    return track[cell]
  }
  return finishCenter()
}

/** 某颜色本回合应高亮的格子（起飞格 + 冲刺道 + 本色走廊） */
export function highlightCellsFor(color: Color): GridPos[] {
  const track = trackCellCenters()
  const start = track[START_INDEX[color]]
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

/** 叠子偏移：同一格多枚时扇形排开 */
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
