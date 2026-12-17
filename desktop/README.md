# Desktop 棋类

独立于商城后端的桌面端棋类项目。进入后先选游戏：

- **中国象棋**：你执红，黑方机器人应着
- **飞行棋**：掷骰起飞；支持二人 / 四人；你执红，其余为机器人

## 技术栈

- Vue 3 + TypeScript + Vite + Pinia + Vue Router
- 规则不依赖 Vue。象棋在 `src/xiangqi/`，飞行棋在 `src/flying/`

## 规则写在哪

两边都是同一套分法：棋子（或飞机）自己知道怎么动，棋盘只负责摆放和坐标，对局对象负责回合和胜负，机器人单独一个类。界面通过这几个对象走子，不自己判断规则。

- 象棋说明：[src/xiangqi/LOGIC.md](src/xiangqi/LOGIC.md)
- 飞行棋说明：[src/flying/LOGIC.md](src/flying/LOGIC.md)

象棋对外是 `XiangqiGame`、`Board` 和各兵种类。飞行棋对外是 `FlyingGame`、`Plane`。绘制坐标在 `src/flying/layout.ts`，和能不能走分开。

## 开发

```bash
npm install
npm run dev
```

默认 `http://localhost:5176/`。第一次启动会下载皮卡鱼引擎和约 50 MB 权重到 `public/engine/pikafish/`，这两个文件不进 git。象棋页可以分别调节搜索层数、思考时间和节点上限。

## 脚本

- `npm run dev` 开发
- `npm run build` 类型检查 + 构建
- `npm run lint` / `npm run lint:fix` ESLint
- `npm run format` / `npm run format:check` Prettier
- `npm run test:rules` 象棋和飞行棋的规则样例
