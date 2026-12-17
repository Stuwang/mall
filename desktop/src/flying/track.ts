import type { Color } from './color'
import { isOnMainTrack, TRACK_LEN } from './progress'

/**
 * 各方起飞格在主环上的下标。
 * 下标必须和 layout.ts 里 trackCellCenters() 的顺序一致：红方起飞是第 0 格，顺时针。
 */
export const START_INDEX: Record<Color, number> = {
  red: 0,
  green: 13,
  blue: 26,
  yellow: 39,
}

/** 主航线上的全局格号。不在主航线（机场、冲刺、终点）返回 null。 */
export function toGlobalCell(color: Color, progress: number): number | null {
  if (!isOnMainTrack(progress)) {
    return null
  }
  return (START_INDEX[color] + progress) % TRACK_LEN
}
