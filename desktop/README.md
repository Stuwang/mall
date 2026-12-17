# Desktop 棋类

独立于商城后端的桌面端棋类项目。进入后先选游戏：

- **中国象棋**：你执红，黑方机器人应着
- **飞行棋**：掷骰起飞；支持二人 / 四人；你执红，其余为机器人

## 技术栈

- Vue 3 + TypeScript + Vite + Pinia + Vue Router
- 规则与 AI 分别在 `src/xiangqi/`、`src/flying/`，不依赖 Vue

## 开发

```bash
npm install
npm run dev
```

默认 `http://localhost:5176/`。

## 脚本

- `npm run dev` 开发
- `npm run build` 类型检查 + 构建
- `npm run lint` / `npm run lint:fix` ESLint
- `npm run format` / `npm run format:check` Prettier
- `npm run test:rules` 象棋规则样例
