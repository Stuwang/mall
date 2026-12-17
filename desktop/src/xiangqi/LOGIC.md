# 中国象棋规则

改规则时先看这张表，不要从界面往回翻。

| 要改什么                     | 打开                                                    |
| ---------------------------- | ------------------------------------------------------- |
| 某个兵种怎么走               | `piece/` 里对应的类                                     |
| 能不能落到己方棋子上         | `piece/land.ts`                                         |
| 九宫、河界、坐标             | `coord.ts`                                              |
| 开局怎么摆、棋盘怎么读写     | `board.ts` 的 `Board`                                   |
| 将军、对脸、将死、困毙、和棋 | `game.ts` 的 `XiangqiGame.settle`                       |
| 机器人怎么选着               | `pikafish.ts`、`uci.ts`；失败时退回 `ai.ts`             |
| 点选、动画、文案             | `stores/xiangqiStore.ts`、`components/XiangqiBoard.vue` |

界面只调用 `XiangqiGame`：`start`、`legalMovesFrom`、`play`。不要在 Vue 里重写走法。

## 坐标

`file` 0–8，从左到右。`rank` 0–9，红方底线是 0，黑方底线是 9。

九宫是 file 3–5。红方 rank 0–2，黑方 rank 7–9。

河界在 rank 4 和 rank 5 之间。红方未过河是 rank ≤ 4，黑方未过河是 rank ≥ 5。

## 棋子

每个兵种一个类，只实现 `destinations`：从当前格能落到哪些格子。这里不看「走完会不会被将」。

- `King` 帅/将：九宫内直走一格。
- `Advisor` 仕/士：九宫内斜走一格。
- `Elephant` 相/象：走田。对角一格是眼，有子就不能走。不能过河。
- `Horse` 马：走日。正交一格是马腿，有子就不能走。腿走出棋盘不算蹩腿。
- `Chariot` 车：直线，空格可停，吃掉遇到的第一颗对方子后停止。
- `Cannon` 炮：没翻山时只能走到空格。越过恰好一个棋子后，只能吃对方的子。
- `Pawn` 兵/卒：未过河只能向前一格。过河后可以左右，不能后退。

红方向 rank 增大的方向走，黑方相反。

## 一着棋什么时候合法

`XiangqiGame.play` 按这个顺序判断：

1. 对局还在进行，而且是当前行棋方的子。
2. 落点来自这枚棋子的 `destinations`。
3. 走完之后，己方将/帅没有被攻击，也没有和对方将帅对脸。

对脸：双方将帅在同一列，中间一颗子都没有。对脸算被将军，所以造成对脸的着法不合法。将帅不在棋盘上也算被将军。

## 终局

结算在 `XiangqiGame.settle`，只看「现在该谁走」：

1. 没有任何合法着法，并且正在被将军：将死，对方胜。
2. 没有任何合法着法，但没有被将军：困毙，也判行棋方负。这里不判和。
3. 同一个局面出现第 3 次：和棋。局面包括棋子位置和轮到谁走。无子可走时优先判将死或困毙，不判和。
4. 否则继续。

`play` 返回新的 `XiangqiGame`，不改原来的对象。搜索用 `playUnchecked`，调用方必须已经确认着法合法。

## 机器人

对局用皮卡鱼出着。界面上的搜索层数、思考时间、节点上限传给 `go`，先达到的限制停手。坐标和命令在 `uci.ts`，浏览器线程在 `pikafish.ts`。

皮卡鱼起不来时退回 `ai.ts` 的 `XiangqiAi`。它用红方视角打分，正分对红有利，默认看 3 步。子力和位置分写在 `ai.ts` 顶部。

## 给界面的用法

```ts
let game = XiangqiGame.start()
const targets = game.legalMovesFrom({ file: 0, rank: 3 })
game = game.play(targets[0])
game.board.at({ file: 0, rank: 4 })
game.result // 'playing' | 'checkmate' | 'stalemate' | 'draw'
```

残局和测试用 `Board.empty().with(...)` 摆子，再用 `XiangqiGame.fromPosition(board, 'red')`。`with` 不检查走法。
