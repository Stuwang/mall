# Desktop 棋类

独立于商城后端的桌面端棋类项目。当前实现中国象棋人机对战：你执红，黑方由机器人应着。

## 技术栈

- Vue 3 + TypeScript + Vite + Pinia + Vue Router
- 规则与 AI 在 `src/xiangqi/`，不依赖 Vue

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
- `npm run test:rules` 规则样例（马腿、炮打子、对脸、送将）
