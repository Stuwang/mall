import { COLOR_INDEX, type Color } from './color'
import { PLANES_PER_SIDE } from './progress'

/** 一架飞机。id 是该颜色里的 0–3，progress 的含义见 progress.ts。 */
export class Plane {
  readonly id: number
  readonly color: Color
  readonly progress: number

  constructor(id: number, color: Color, progress: number) {
    this.id = id
    this.color = color
    this.progress = progress
  }

  /** 全局编号：颜色序号 × 4 + id。界面和动画用它认准同一架。 */
  get key(): number {
    return planeKey(this)
  }

  at(progress: number): Plane {
    return new Plane(this.id, this.color, progress)
  }
}

export function planeKey(plane: { color: Color; id: number }): number {
  return COLOR_INDEX[plane.color] * PLANES_PER_SIDE + plane.id
}
