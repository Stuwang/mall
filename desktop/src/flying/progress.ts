/**
 * 一架飞机的航程。数字就是飞机在自己航线上的位置。
 *
 * -1        机场，还没起飞
 *  0        起飞格（主航线第 1 格）
 *  1..50    主航线，相对本方起飞格往前走的步数
 * 51..55    本方冲刺道，共 5 格
 * 56        到达终点
 *
 * 主环一共 52 格，但每架飞机只在主环上走到第 51 格（progress 50），
 * 下一步进入自己的冲刺道，而不是继续绕圈。
 */

export const YARD = -1
export const TAKEOFF = 0
/** 主航线上的最后一格（含）。 */
export const TRACK_LAST = 50
export const HOME_START = 51
export const FINISHED = 56
/** 主环格数。和 TRACK_LAST 不是同一个数，见文件头说明。 */
export const TRACK_LEN = 52
/** 一方最多几架。飞机编号和快捷键 1–4 都按这个上限排。 */
export const PLANES_PER_SIDE = 4
export type PieceCount = 1 | 2 | 4

export function isInYard(progress: number): boolean {
  return progress < TAKEOFF
}

export function isOnMainTrack(progress: number): boolean {
  return progress >= TAKEOFF && progress <= TRACK_LAST
}

export function isInHome(progress: number): boolean {
  return progress >= HOME_START && progress < FINISHED
}

export function isFinished(progress: number): boolean {
  return progress >= FINISHED
}

/**
 * 当前航程加上骰子之后落到哪。
 * 在机场时只有 6 点能到起飞格；已经到达的不能再走；超过终点的步数作废。
 */
export function destination(progress: number, dice: number): number | null {
  if (isInYard(progress)) {
    return dice === 6 ? TAKEOFF : null
  }
  if (isFinished(progress)) {
    return null
  }
  const next = progress + dice
  if (next > FINISHED) {
    return null
  }
  return next
}

/** 从 from 走到 to 经过的航程，含终点，不含起点。起飞只有一步。 */
export function progressSteps(from: number, to: number): number[] {
  if (from < TAKEOFF) {
    return [to]
  }
  const steps: number[] = []
  for (let progress = from + 1; progress <= to; progress++) {
    steps.push(progress)
  }
  return steps
}
