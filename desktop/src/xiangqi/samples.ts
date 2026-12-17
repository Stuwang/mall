import { Board } from './board'
import { createPiece } from './piece'
import { XiangqiGame } from './game'
import { goCommand, moveFromUci, moveToUci, positionCommand } from './uci'

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) {
    throw new Error(message)
  }
}

function hasMove(
  game: XiangqiGame,
  fromFile: number,
  fromRank: number,
  toFile: number,
  toRank: number,
): boolean {
  return game
    .legalMoves()
    .some(
      (move) =>
        move.from.file === fromFile &&
        move.from.rank === fromRank &&
        move.to.file === toFile &&
        move.to.rank === toRank,
    )
}

/** 马腿、炮打子、对脸、不能送将。 */
function runRuleSamples(): void {
  {
    const board = Board.initial().with({ file: 1, rank: 1 }, createPiece('red', 'pawn'))
    const game = XiangqiGame.fromPosition(board, 'red')
    assert(!hasMove(game, 1, 0, 2, 2), '马被蹩腿不应走到 (2,2)')
    assert(!hasMove(game, 1, 0, 0, 2), '马被蹩腿不应走到 (0,2)')
  }

  {
    const board = Board.empty()
      .with({ file: 4, rank: 0 }, createPiece('red', 'king'))
      .with({ file: 3, rank: 0 }, createPiece('red', 'advisor'))
      .with({ file: 4, rank: 9 }, createPiece('black', 'king'))
      .with({ file: 3, rank: 9 }, createPiece('black', 'advisor'))
      .with({ file: 0, rank: 4 }, createPiece('red', 'cannon'))
      .with({ file: 4, rank: 4 }, createPiece('red', 'pawn'))
      .with({ file: 8, rank: 4 }, createPiece('black', 'chariot'))
    const game = XiangqiGame.fromPosition(board, 'red')
    assert(hasMove(game, 0, 4, 8, 4), '炮隔一子应能打到目标')
    assert(!hasMove(game, 0, 4, 7, 4), '炮隔一子不能落到空位')
  }

  {
    let board = Board.empty()
      .with({ file: 4, rank: 0 }, createPiece('red', 'king'))
      .with({ file: 4, rank: 9 }, createPiece('black', 'king'))
    assert(board.kingsFace(), '同列无子应对脸')
    board = board.with({ file: 4, rank: 5 }, createPiece('red', 'pawn'))
    assert(!board.kingsFace(), '中间有子不应对脸')
  }

  {
    const board = Board.empty()
      .with({ file: 4, rank: 0 }, createPiece('red', 'king'))
      .with({ file: 4, rank: 9 }, createPiece('black', 'king'))
      .with({ file: 4, rank: 5 }, createPiece('red', 'chariot'))
      .with({ file: 3, rank: 0 }, createPiece('red', 'advisor'))
      .with({ file: 3, rank: 9 }, createPiece('black', 'advisor'))
    const game = XiangqiGame.fromPosition(board, 'red')
    assert(!hasMove(game, 4, 5, 3, 5), '车离开对脸线应属送将')
    assert(hasMove(game, 4, 5, 4, 8), '车沿对脸线靠近黑将应合法')
  }

  {
    const game = XiangqiGame.start()
    assert(!game.inCheck, '开局红方不应被将军')
    assert(game.legalMoves().length > 0, '开局应有合法着法')
    const next = game.play({ from: { file: 0, rank: 3 }, to: { file: 0, rank: 4 } })
    assert(next.sideToMove === 'black', '红走后应轮黑')
    assert(next.board.at({ file: 0, rank: 4 })?.kind === 'pawn', '兵应前进到 rank 4')
    assert(game.board.at({ file: 0, rank: 3 })?.kind === 'pawn', '走子不应改动原对局')
  }

  {
    const board = Board.initial()
    const copy = board.with({ file: 0, rank: 0 }, null)
    assert(board.at({ file: 0, rank: 0 })?.kind === 'chariot', 'with 不应改动原棋盘')
    assert(copy.at({ file: 0, rank: 0 }) === null, 'with 应拿掉副本上的车')
  }

  {
    const board = Board.empty()
      .with({ file: 4, rank: 0 }, createPiece('red', 'king'))
      .with({ file: 3, rank: 0 }, createPiece('red', 'advisor'))
      .with({ file: 5, rank: 9 }, createPiece('black', 'king'))
      .with({ file: 3, rank: 9 }, createPiece('black', 'advisor'))
      .with({ file: 4, rank: 7 }, createPiece('black', 'chariot'))
    assert(board.kingInCheck('red'), '黑车直面红帅应为将军')
  }
}

function runUciSamples(): void {
  const horse = { from: { file: 1, rank: 0 }, to: { file: 2, rank: 2 } }
  assert(moveToUci(horse) === 'b0c2', '红马起步应记成 b0c2')
  const back = moveFromUci('b0c2')
  assert(back?.from.file === 1 && back.from.rank === 0, 'b0 应落在 file 1 rank 0')
  assert(back?.to.file === 2 && back.to.rank === 2, 'c2 应落在 file 2 rank 2')
  assert(moveFromUci('b10c2') === null, '两位数字的坐标不接受')
  assert(positionCommand([]) === 'position startpos', '没有着法时用 startpos')
  assert(
    positionCommand([horse]) === 'position startpos moves b0c2',
    '着法序列应接在 startpos 后面',
  )
  assert(
    goCommand({ depth: 8, movetimeMs: 800, nodes: 100000 }) === 'go depth 8 movetime 800 nodes 100000',
    '三项限制都要写进 go',
  )
  assert(goCommand({ depth: 0, movetimeMs: 0, nodes: 0 }) === 'go movetime 800', '都不限时用 800 毫秒')
}

runRuleSamples()
runUciSamples()
console.log('xiangqi rule samples passed')
