import type { BoardView } from './boardView'
import { FILES, RANKS, type Square } from './coord'
import { createPiece, KIND_CODE, type Piece, type PieceKind } from './piece'
import type { Side } from './side'
import { opposite } from './side'

type Grid = Array<Array<Piece | null>>

function emptyGrid(): Grid {
  return Array.from({ length: RANKS }, () => Array.from({ length: FILES }, () => null))
}

/**
 * 棋盘。格子按 rank、file 存放，棋子对象不可变，走子返回新棋盘。
 * 规则见 LOGIC.md。
 */
export class Board implements BoardView {
  private readonly grid: Grid

  private constructor(grid: Grid) {
    this.grid = grid
  }

  static empty(): Board {
    return new Board(emptyGrid())
  }

  /** 标准开局。 */
  static initial(): Board {
    const grid = emptyGrid()
    const put = (file: number, rank: number, side: Side, kind: PieceKind) => {
      grid[rank][file] = createPiece(side, kind)
    }

    const back: PieceKind[] = [
      'chariot',
      'horse',
      'elephant',
      'advisor',
      'king',
      'advisor',
      'elephant',
      'horse',
      'chariot',
    ]
    for (let file = 0; file < FILES; file++) {
      put(file, 0, 'red', back[file])
      put(file, 9, 'black', back[file])
    }
    put(1, 2, 'red', 'cannon')
    put(7, 2, 'red', 'cannon')
    put(1, 7, 'black', 'cannon')
    put(7, 7, 'black', 'cannon')
    for (const file of [0, 2, 4, 6, 8]) {
      put(file, 3, 'red', 'pawn')
      put(file, 6, 'black', 'pawn')
    }
    return new Board(grid)
  }

  at(sq: Square): Piece | null {
    return this.cell(sq.rank, sq.file)
  }

  /** 界面按下标读格。越界返回 null。 */
  cell(rank: number, file: number): Piece | null {
    if (rank < 0 || rank >= RANKS || file < 0 || file >= FILES) {
      return null
    }
    return this.grid[rank][file]
  }

  /** 摆子，返回新棋盘。传 null 表示拿掉。测试和残局用，不检查走法。 */
  with(sq: Square, piece: Piece | null): Board {
    const grid = this.grid.map((row) => row.slice())
    grid[sq.rank][sq.file] = piece
    return new Board(grid)
  }

  /** 把 from 的子放到 to，吃掉落点上的子。不检查走法。 */
  moved(from: Square, to: Square): Board {
    const grid = this.grid.map((row) => row.slice())
    grid[to.rank][to.file] = grid[from.rank][from.file]
    grid[from.rank][from.file] = null
    return new Board(grid)
  }

  pieces(): Array<{ at: Square; piece: Piece }> {
    return this.piecesWhere(() => true)
  }

  piecesOf(side: Side): Array<{ at: Square; piece: Piece }> {
    return this.piecesWhere((piece) => piece.side === side)
  }

  findKing(side: Side): Square | null {
    for (const item of this.piecesOf(side)) {
      if (item.piece.kind === 'king') {
        return item.at
      }
    }
    return null
  }

  /** 双方将帅同一列且中间没有子。 */
  kingsFace(): boolean {
    const red = this.findKing('red')
    const black = this.findKing('black')
    if (!red || !black || red.file !== black.file) {
      return false
    }
    const lo = Math.min(red.rank, black.rank)
    const hi = Math.max(red.rank, black.rank)
    for (let rank = lo + 1; rank < hi; rank++) {
      if (this.grid[rank][red.file]) {
        return false
      }
    }
    return true
  }

  /**
   * side 的将/帅是否被攻击。
   * 将帅不在盘上、或与对方对脸，都算被将军。
   */
  kingInCheck(side: Side): boolean {
    const king = this.findKing(side)
    if (!king) {
      return true
    }
    if (this.kingsFace()) {
      return true
    }
    for (const item of this.piecesOf(opposite(side))) {
      for (const to of item.piece.destinations(this, item.at)) {
        if (to.file === king.file && to.rank === king.rank) {
          return true
        }
      }
    }
    return false
  }

  /** 三次重复用的局面键：行棋方 + 每个棋子的位置和种类。 */
  positionKey(sideToMove: Side): string {
    const parts: string[] = [sideToMove]
    for (const item of this.pieces()) {
      const { at, piece } = item
      parts.push(`${at.file}${at.rank}${piece.side[0]}${KIND_CODE[piece.kind]}`)
    }
    return parts.join('|')
  }

  private piecesWhere(match: (piece: Piece) => boolean): Array<{ at: Square; piece: Piece }> {
    const out: Array<{ at: Square; piece: Piece }> = []
    for (let rank = 0; rank < RANKS; rank++) {
      for (let file = 0; file < FILES; file++) {
        const piece = this.grid[rank][file]
        if (piece && match(piece)) {
          out.push({ at: { file, rank }, piece })
        }
      }
    }
    return out
  }
}
