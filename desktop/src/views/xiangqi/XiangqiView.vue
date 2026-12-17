<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'
import XiangqiBoard from '@/components/XiangqiBoard.vue'
import { useXiangqiStore } from '@/stores/xiangqiStore'

const store = useXiangqiStore()
const { statusText, game, aiThinking } = storeToRefs(store)
</script>

<template>
  <div class="game-shell xiangqi-page">
    <div class="game-top">
      <RouterLink class="back-link" to="/">← 返回大厅</RouterLink>
    </div>

    <header class="header">
      <div>
        <p class="eyebrow">Xiangqi</p>
        <h1>中国象棋</h1>
        <p class="lead">你执红，黑方由机器人应着。先点本方棋子，再点落点。</p>
      </div>
      <div class="badge" :class="{ thinking: aiThinking }">{{ statusText }}</div>
    </header>

    <div class="layout">
      <div class="board-wrap">
        <XiangqiBoard />
      </div>

      <aside class="game-panel side">
        <div class="side-title">对局信息</div>
        <dl class="meta">
          <div>
            <dt>行棋方</dt>
            <dd>
              <span class="dot" :class="game.sideToMove" />
              {{ game.sideToMove === 'red' ? '红方' : '黑方' }}
            </dd>
          </div>
          <div>
            <dt>已走</dt>
            <dd>{{ game.moves.length }} 手</dd>
          </div>
          <div>
            <dt>状态</dt>
            <dd>{{ statusText }}</dd>
          </div>
        </dl>
        <button type="button" class="primary-btn" @click="store.newGame()">新对局</button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 22px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8b5a2b;
}

.header h1 {
  margin: 0 0 8px;
  font-size: clamp(28px, 4vw, 36px);
  font-weight: 750;
  letter-spacing: -0.02em;
}

.lead {
  margin: 0;
  max-width: 36em;
  color: var(--muted);
}

.badge {
  flex: 0 0 auto;
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--line);
  font-weight: 650;
  box-shadow: var(--shadow);
}

.badge.thinking {
  color: #1d4ed8;
  background: rgba(219, 234, 254, 0.9);
}

.layout {
  display: grid;
  grid-template-columns: minmax(300px, 560px) minmax(220px, 260px);
  gap: 24px;
  align-items: start;
}

@media (max-width: 800px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
  }
}

.board-wrap {
  padding: 18px;
  border-radius: 20px;
  background:
    radial-gradient(circle at 20% 15%, rgba(255, 255, 255, 0.35), transparent 40%),
    linear-gradient(160deg, #6b3a14 0%, #3f210c 100%);
  box-shadow:
    0 24px 48px rgba(62, 32, 12, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.side-title {
  margin-bottom: 14px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.meta {
  margin: 0 0 20px;
  display: grid;
  gap: 12px;
}

.meta div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
}

.meta dt {
  margin: 0;
  color: var(--muted);
}

.meta dd {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 650;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.dot.red {
  background: #c41e3a;
}

.dot.black {
  background: #111827;
}
</style>
