import { Board } from './board'
import { sameSquare, type Square } from './coord'
import { sameMove, type Move } from './move'
import { opposite, type Side } from './side'

export type GameResult = 'playing' | 'checkmate' | 'stalemate' | 'draw'

interface GameFields {
  board: Board
  sideToMove: Side
  moves: readonly Move[]
  seen: Readonly<Record<string, number>>
  result: GameResult
  inCheck: boolean
  winner: Side | null
}

/**
 * 一盘棋。走子返回新对局，不修改当前对象。
 * 终局规则在 settle。详见 LOGIC.md。
 */
export class XiangqiGame {
  readonly board: Board
  readonly sideToMove: Side
  readonly moves: readonly Move[]
  readonly result: GameResult
  readonly inCheck: boolean
  readonly winner: Side | null
  /** 含行棋方的局面出现次数。 */
  private readonly seen: Readonly<Record<string, number>>

  private constructor(fields: GameFields) {
    this.board = fields.board
    this.sideToMove = fields.sideToMove
    this.moves = fields.moves
    this.seen = fields.seen
    this.result = fields.result
    this.inCheck = fields.inCheck
    this.winner = fields.winner
  }

  static start(): XiangqiGame {
    const board = Board.initial()
    return XiangqiGame.open(board, 'red', [])
  }

  /** 从指定局面开始。会结算将军、将死和重复。测试、残局用。 */
  static fromPosition(board: Board, sideToMove: Side): XiangqiGame {
    return XiangqiGame.open(board, sideToMove, [])
  }

  legalMoves(): Move[] {
    if (this.result !== 'playing') {
      return []
    }
    return XiangqiGame.legalMovesOn(this.board, this.sideToMove)
  }

  legalMovesFrom(from: Square): Move[] {
    if (this.result !== 'playing') {
      return []
    }
    const piece = this.board.at(from)
    if (!piece || piece.side !== this.sideToMove) {
      return []
    }
    const out: Move[] = []
    for (const to of piece.destinations(this.board, from)) {
      if (XiangqiGame.safe(this.board, this.sideToMove, from, to)) {
        out.push({ from, to })
      }
    }
    return out
  }

  /** 走一步。着法不合法、或对局已结束时抛错。 */
  play(move: Move): XiangqiGame {
    if (this.result !== 'playing') {
      throw new Error('对局已结束')
    }
    const ok = this.legalMoves().some((item) => sameMove(item, move))
    if (!ok) {
      throw new Error('非法着法')
    }
    return this.playUnchecked(move)
  }

  /** 搜索用。调用方保证 move 来自 legalMoves。 */
  playUnchecked(move: Move): XiangqiGame {
    const board = this.board.moved(move.from, move.to)
    const sideToMove = opposite(this.sideToMove)
    const seen = { ...this.seen }
    const key = board.positionKey(sideToMove)
    seen[key] = (seen[key] ?? 0) + 1
    return XiangqiGame.settle(board, sideToMove, [...this.moves, move], seen)
  }

  private static open(board: Board, sideToMove: Side, moves: readonly Move[]): XiangqiGame {
    const key = board.positionKey(sideToMove)
    return XiangqiGame.settle(board, sideToMove, moves, { [key]: 1 })
  }

  /**
   * 根据「当前该谁走」结算终局：
   * 1. 没有任何合法着法：被将军则将死，否则困毙。两种都判行棋方负。
   * 2. 这个局面（含行棋方）已经出现过 3 次：和棋。
   * 3. 否则继续。
   */
  private static settle(
    board: Board,
    sideToMove: Side,
    moves: readonly Move[],
    seen: Readonly<Record<string, number>>,
  ): XiangqiGame {
    const inCheck = board.kingInCheck(sideToMove)
    const hasMove = XiangqiGame.hasAnyMove(board, sideToMove)

    if (!hasMove) {
      return new XiangqiGame({
        board,
        sideToMove,
        moves,
        seen,
        inCheck,
        result: inCheck ? 'checkmate' : 'stalemate',
        winner: opposite(sideToMove),
      })
    }

    const count = seen[board.positionKey(sideToMove)] ?? 0
    if (count >= 3) {
      return new XiangqiGame({
        board,
        sideToMove,
        moves,
        seen,
        inCheck,
        result: 'draw',
        winner: null,
      })
    }

    return new XiangqiGame({
      board,
      sideToMove,
      moves,
      seen,
      inCheck,
      result: 'playing',
      winner: null,
    })
  }

  private static hasAnyMove(board: Board, side: Side): boolean {
    for (const item of board.piecesOf(side)) {
      for (const to of item.piece.destinations(board, item.at)) {
        if (XiangqiGame.safe(board, side, item.at, to)) {
          return true
        }
      }
    }
    return false
  }

  private static legalMovesOn(board: Board, side: Side): Move[] {
    const out: Move[] = []
    for (const item of board.piecesOf(side)) {
      for (const to of item.piece.destinations(board, item.at)) {
        if (XiangqiGame.safe(board, side, item.at, to)) {
          out.push({ from: item.at, to })
        }
      }
    }
    return out
  }

  /** 走完之后，己方不能被将军（含对脸）。 */
  private static safe(board: Board, side: Side, from: Square, to: Square): boolean {
    if (sameSquare(from, to)) {
      return false
    }
    return !board.moved(from, to).kingInCheck(side)
  }
}
