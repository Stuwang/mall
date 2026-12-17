import { cloneBoard, createInitialBoard, emptyBoard, setPiece } from './board'
import { applyMove, createInitialGame, isInCheck, kingsFaceEachOther, legalMoves } from './rules'
import type { Board, GameState, Move } from './types'

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) {
    throw new Error(message)
  }
}

function hasMove(
  moves: Move[],
  fromFile: number,
  fromRank: number,
  toFile: number,
  toRank: number,
): boolean {
  return moves.some(
    (m) =>
      m.from.file === fromFile &&
      m.from.rank === fromRank &&
      m.to.file === toFile &&
      m.to.rank === toRank,
  )
}

function gameFrom(board: Board, sideToMove: GameState['sideToMove']): GameState {
  return {
    board,
    sideToMove,
    moves: [],
    positionCounts: {},
    result: 'playing',
    inCheck: false,
    winner: null,
  }
}

/** 纯函数样例：马腿、炮打子、对脸、不能送将 */
export function runRuleSamples(): void {
  // 马腿：红马在 (1,0)，右前方有子挡腿时不能到 (2,2)
  {
    const board = createInitialBoard()
    // 初始红马 (1,0) 的腿在 (1,1) 为空；放一兵挡腿
    setPiece(board, { file: 1, rank: 1 }, { side: 'red', kind: 'pawn' })
    const game = gameFrom(board, 'red')
    const moves = legalMoves(game)
    assert(!hasMove(moves, 1, 0, 2, 2), '马被蹩腿不应走到 (2,2)')
    assert(!hasMove(moves, 1, 0, 0, 2), '马被蹩腿不应走到 (0,2)')
  }

  // 炮打子：需要恰好一架
  {
    const board = emptyBoard()
    setPiece(board, { file: 4, rank: 0 }, { side: 'red', kind: 'king' })
    setPiece(board, { file: 3, rank: 0 }, { side: 'red', kind: 'advisor' })
    setPiece(board, { file: 4, rank: 9 }, { side: 'black', kind: 'king' })
    setPiece(board, { file: 3, rank: 9 }, { side: 'black', kind: 'advisor' })
    setPiece(board, { file: 0, rank: 4 }, { side: 'red', kind: 'cannon' })
    setPiece(board, { file: 4, rank: 4 }, { side: 'red', kind: 'pawn' }) // 炮架
    setPiece(board, { file: 8, rank: 4 }, { side: 'black', kind: 'chariot' })
    const game = gameFrom(board, 'red')
    const moves = legalMoves(game)
    assert(hasMove(moves, 0, 4, 8, 4), '炮隔一子应能打到目标')
    assert(!hasMove(moves, 0, 4, 7, 4), '炮隔一子不能落到空位吃法')
  }

  // 将帅对脸非法
  {
    const board = emptyBoard()
    setPiece(board, { file: 4, rank: 0 }, { side: 'red', kind: 'king' })
    setPiece(board, { file: 4, rank: 9 }, { side: 'black', kind: 'king' })
    assert(kingsFaceEachOther(board), '同列无子应对脸')
    setPiece(board, { file: 4, rank: 5 }, { side: 'red', kind: 'pawn' })
    assert(!kingsFaceEachOther(board), '中间有子不应对脸')
  }

  // 不能送将：红车挡住将帅对脸线，走开后对脸则非法
  {
    const board = emptyBoard()
    setPiece(board, { file: 4, rank: 0 }, { side: 'red', kind: 'king' })
    setPiece(board, { file: 4, rank: 9 }, { side: 'black', kind: 'king' })
    setPiece(board, { file: 4, rank: 5 }, { side: 'red', kind: 'chariot' })
    setPiece(board, { file: 3, rank: 0 }, { side: 'red', kind: 'advisor' })
    setPiece(board, { file: 3, rank: 9 }, { side: 'black', kind: 'advisor' })
    const game = gameFrom(board, 'red')
    const moves = legalMoves(game)
    assert(!hasMove(moves, 4, 5, 3, 5), '车离开对脸线应属送将')
    assert(hasMove(moves, 4, 5, 4, 8), '车沿对脸线吃靠近黑将应合法')
  }

  // 开局可走且红方未被将军
  {
    const game = createInitialGame()
    assert(!game.inCheck, '开局红方不应被将军')
    assert(legalMoves(game).length > 0, '开局应有合法着法')
    const next = applyMove(game, { from: { file: 0, rank: 3 }, to: { file: 0, rank: 4 } })
    assert(next.sideToMove === 'black', '红走后应轮黑')
    assert(next.board[4][0]?.kind === 'pawn', '兵应前进到 rank 4')
  }

  // clone 不影响原盘
  {
    const board = createInitialBoard()
    const copy = cloneBoard(board)
    setPiece(copy, { file: 0, rank: 0 }, null)
    assert(board[0][0]?.kind === 'chariot', 'cloneBoard 不应改动原盘')
  }

  // isInCheck 样例：黑车顶帅
  {
    const board = emptyBoard()
    setPiece(board, { file: 4, rank: 0 }, { side: 'red', kind: 'king' })
    setPiece(board, { file: 3, rank: 0 }, { side: 'red', kind: 'advisor' })
    setPiece(board, { file: 5, rank: 9 }, { side: 'black', kind: 'king' })
    setPiece(board, { file: 3, rank: 9 }, { side: 'black', kind: 'advisor' })
    setPiece(board, { file: 4, rank: 7 }, { side: 'black', kind: 'chariot' })
    assert(isInCheck(board, 'red'), '黑车直面红帅应为将军')
  }
}

runRuleSamples()
console.log('xiangqi rule samples passed')
