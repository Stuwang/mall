import { sameSquare, type Square } from './coord'

export interface Move {
  from: Square
  to: Square
}

export function sameMove(a: Move, b: Move): boolean {
  return sameSquare(a.from, b.from) && sameSquare(a.to, b.to)
}
