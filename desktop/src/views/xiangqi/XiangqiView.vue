<script setup lang="ts">
import { storeToRefs } from 'pinia'
import XiangqiBoard from '@/components/XiangqiBoard.vue'
import { useXiangqiStore } from '@/stores/xiangqiStore'

const store = useXiangqiStore()
const { statusText, game, aiThinking } = storeToRefs(store)
</script>

<template>
  <div class="page">
    <header class="header">
      <h1>中国象棋</h1>
      <p>你执红，黑方由机器人应着。</p>
    </header>

    <div class="layout">
      <XiangqiBoard />

      <aside class="panel">
        <div class="status" :class="{ thinking: aiThinking }">{{ statusText }}</div>
        <dl class="meta">
          <div>
            <dt>行棋方</dt>
            <dd>{{ game.sideToMove === 'red' ? '红' : '黑' }}</dd>
          </div>
          <div>
            <dt>已走</dt>
            <dd>{{ game.moves.length }} 手</dd>
          </div>
        </dl>
        <button type="button" class="btn" @click="store.newGame()">新对局</button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page {
  width: min(960px, calc(100% - 32px));
  margin: 0 auto;
  padding: 28px 0 48px;
}

.header h1 {
  margin: 0 0 6px;
  font-size: 28px;
  font-weight: 700;
}

.header p {
  margin: 0 0 24px;
  color: #6b7280;
}

.layout {
  display: grid;
  grid-template-columns: minmax(280px, 520px) minmax(200px, 240px);
  gap: 28px;
  align-items: start;
}

@media (max-width: 760px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

.panel {
  min-width: 200px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.status {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
}

.status.thinking {
  color: #2563eb;
}

.meta {
  margin: 0 0 20px;
  display: grid;
  gap: 10px;
}

.meta div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.meta dt {
  margin: 0;
  color: #6b7280;
}

.meta dd {
  margin: 0;
  font-weight: 600;
}

.btn {
  width: 100%;
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #111827;
  color: #fff;
  font-size: 15px;
  cursor: pointer;
}

.btn:hover {
  background: #1f2937;
}
</style>
