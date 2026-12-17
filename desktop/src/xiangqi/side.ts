/** 红方在棋盘底部，黑方在顶部。 */
export type Side = 'red' | 'black'

export function opposite(side: Side): Side {
  return side === 'red' ? 'black' : 'red'
}

/** 红方向 rank 增大的方向走，黑方相反。 */
export function forward(side: Side): number {
  return side === 'red' ? 1 : -1
}
