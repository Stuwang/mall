<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'
import FlyingBoard from '@/components/FlyingBoard.vue'
import { colorLabel, isFinished, type Color, type PieceCount, type PlayerMode } from '@/flying'
import { useFlyingStore } from '@/stores/flyingStore'

const store = useFlyingStore()
const {
  game,
  mode,
  pieceCount,
  hotkeys,
  cheatOn,
  cheatFace,
  statusText,
  canRoll,
  canSelect,
  busy,
} = storeToRefs(store)

const rebinding = ref(false)

function finishedCount(color: Color): number {
  return game.value.planes.filter((p) => p.color === color && isFinished(p.progress)).length
}

function switchMode(next: PlayerMode): void {
  if (busy.value) {
    return
  }
  store.setMode(next)
}

function switchPieces(next: PieceCount): void {
  if (busy.value) {
    return
  }
  store.setPieceCount(next)
}

function keyLabel(code: string): string {
  if (code === 'Space') {
    return '空格'
  }
  if (code.startsWith('Key')) {
    return code.slice(3)
  }
  if (code.startsWith('Digit')) {
    return code.slice(5)
  }
  if (code.startsWith('Numpad')) {
    return `小键盘 ${code.slice(6)}`
  }
  return code
}

function pieceIdFromCode(code: string): number | null {
  if (code.startsWith('Digit') || code.startsWith('Numpad')) {
    const n = Number(code.replace('Digit', '').replace('Numpad', ''))
    if (n >= 1 && n <= 4) {
      return n - 1
    }
  }
  return null
}

function isPieceCode(code: string): boolean {
  return pieceIdFromCode(code) !== null
}

function onKeydown(e: KeyboardEvent): void {
  if (rebinding.value) {
    e.preventDefault()
    if (e.code === 'Escape') {
      rebinding.value = false
      return
    }
    if (isPieceCode(e.code)) {
      return
    }
    store.setRollKey(e.code)
    rebinding.value = false
    return
  }

  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    return
  }

  if (e.code === hotkeys.value.rollKey) {
    e.preventDefault()
    if (canRoll.value) {
      void store.roll()
      return
    }
    if (hotkeys.value.moveMode === 'front' && canSelect.value) {
      void store.moveFront()
    }
    return
  }

  if (hotkeys.value.moveMode === 'number' && canSelect.value) {
    const id = pieceIdFromCode(e.code)
    if (id !== null && id < pieceCount.value) {
      e.preventDefault()
      void store.selectPlane('red', id)
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="game-shell flying-page">
    <div class="game-top">
      <RouterLink class="back-link" to="/">← 返回大厅</RouterLink>
    </div>

    <header class="header">
      <div>
        <p class="eyebrow">Flying Chess</p>
        <h1>飞行棋</h1>
        <p class="lead">
          十字棋盘 · 掷到 6 起飞 · 同格撞飞。你执红，其余为机器人。只有一架可走时会自动前进。
        </p>
      </div>
      <div class="badge" :class="{ busy }">{{ statusText }}</div>
    </header>

    <div class="mode-bar">
      <span class="mode-label">人数</span>
      <button
        type="button"
        class="mode-btn"
        :class="{ active: mode === 2 }"
        :disabled="busy"
        @click="switchMode(2)"
      >
        二人模式
      </button>
      <button
        type="button"
        class="mode-btn"
        :class="{ active: mode === 4 }"
        :disabled="busy"
        @click="switchMode(4)"
      >
        四人模式
      </button>
      <span class="mode-label">棋子</span>
      <button
        type="button"
        class="mode-btn"
        :class="{ active: pieceCount === 1 }"
        :disabled="busy"
        @click="switchPieces(1)"
      >
        单子
      </button>
      <button
        type="button"
        class="mode-btn"
        :class="{ active: pieceCount === 2 }"
        :disabled="busy"
        @click="switchPieces(2)"
      >
        双子
      </button>
      <button
        type="button"
        class="mode-btn"
        :class="{ active: pieceCount === 4 }"
        :disabled="busy"
        @click="switchPieces(4)"
      >
        四子
      </button>
    </div>

    <div class="layout">
      <div class="board-wrap">
        <FlyingBoard />
      </div>

      <aside class="game-panel side">
        <div class="side-title">对局信息</div>

        <button type="button" class="primary-btn" :disabled="!canRoll" @click="store.roll()">
          {{ canRoll ? `掷骰子（${keyLabel(hotkeys.rollKey)}）` : busy ? '请稍候…' : '等待走子' }}
        </button>

        <dl class="meta">
          <div v-for="color in game.colors" :key="color">
            <dt>
              <span class="swatch" :class="color" />
              {{ colorLabel(color) }}{{ color === 'red' ? '（你）' : '（AI）' }}
            </dt>
            <dd>{{ finishedCount(color) }} / {{ pieceCount }}</dd>
          </div>
          <div>
            <dt>规则</dt>
            <dd class="hint">6 起飞 / 再掷</dd>
          </div>
        </dl>

        <p v-if="game.phase === 'moving' && game.turn === 'red' && !busy" class="tip">
          点数 {{ game.dice }}。
          {{
            hotkeys.moveMode === 'front'
              ? `${keyLabel(hotkeys.rollKey)} 走最前面的棋子`
              : '按 1–4 指定棋子'
          }}
        </p>

        <div class="side-title">快捷键</div>
        <div class="hotkey-row">
          <span>掷骰</span>
          <button
            type="button"
            class="keycap"
            :class="{ armed: rebinding }"
            @click="rebinding = true"
          >
            {{ rebinding ? '按下按键…' : keyLabel(hotkeys.rollKey) }}
          </button>
        </div>
        <p class="hint-line">
          {{
            hotkeys.moveMode === 'front'
              ? '走子阶段再按同一键，走最前面的棋子。'
              : '走子阶段按 1–4，对应棋子编号。'
          }}
          Esc 取消录制。1–4 不能设成掷骰键。
        </p>
        <div class="mode-bar tight">
          <button
            type="button"
            class="mode-btn"
            :class="{ active: hotkeys.moveMode === 'front' }"
            @click="store.setMoveMode('front')"
          >
            走最前
          </button>
          <button
            type="button"
            class="mode-btn"
            :class="{ active: hotkeys.moveMode === 'number' }"
            @click="store.setMoveMode('number')"
          >
            编号 1–4
          </button>
        </div>

        <div class="side-title">作弊</div>
        <label class="cheat-toggle">
          <input
            type="checkbox"
            :checked="cheatOn"
            @change="store.setCheat(($event.target as HTMLInputElement).checked)"
          />
          指定我方点数
        </label>
        <div class="faces" :class="{ off: !cheatOn }">
          <button
            v-for="face in [1, 2, 3, 4, 5, 6]"
            :key="face"
            type="button"
            class="face"
            :class="{ active: cheatFace === face }"
            :disabled="busy"
            @click="store.pickCheatFace(face)"
          >
            {{ face }}
          </button>
        </div>

        <button type="button" class="primary-btn ghost" :disabled="busy" @click="store.newGame()">
          新对局
        </button>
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
  margin-bottom: 16px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #2563eb;
}

.header h1 {
  margin: 0 0 8px;
  font-size: clamp(28px, 4vw, 36px);
  font-weight: 750;
  letter-spacing: -0.02em;
}

.lead {
  margin: 0;
  max-width: 46em;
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

.badge.busy {
  color: #1d4ed8;
  background: rgba(219, 234, 254, 0.92);
}

.mode-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.mode-label {
  font-size: 13px;
  color: var(--muted);
  font-weight: 650;
}

.mode-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: rgba(255, 255, 255, 0.75);
  cursor: pointer;
  font-weight: 650;
  font-size: 13px;
}

.mode-btn.active {
  background: #0f172a;
  border-color: #0f172a;
  color: #fff;
}

.mode-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.hotkey {
  margin-left: 4px;
  font-size: 12px;
  color: var(--muted);
}

.layout {
  display: grid;
  grid-template-columns: minmax(360px, 760px) minmax(220px, 260px);
  gap: 24px;
  align-items: start;
}

@media (max-width: 980px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
  }
}

.board-wrap {
  padding: 18px 18px 72px;
  border-radius: 22px;
  overflow: auto;
  background:
    radial-gradient(circle at 80% 15%, rgba(147, 197, 253, 0.28), transparent 40%),
    linear-gradient(160deg, #1e3a8a 0%, #0f172a 100%);
  box-shadow: 0 24px 48px rgba(15, 23, 42, 0.28);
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
  margin: 16px 0;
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
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.meta dd {
  margin: 0;
  font-weight: 650;
}

.meta dd.hint {
  font-weight: 550;
  color: #475569;
}

.swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.swatch.red {
  background: #dc2626;
}
.swatch.yellow {
  background: #ca8a04;
}
.swatch.blue {
  background: #2563eb;
}
.swatch.green {
  background: #16a34a;
}

.tip {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(254, 243, 199, 0.8);
  color: #92400e;
  font-size: 13px;
}

.mode-bar.tight {
  margin: 8px 0 16px;
}

.hotkey-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 14px;
}

.keycap {
  min-width: 72px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-weight: 700;
  cursor: pointer;
}

.keycap.armed {
  border-color: #2563eb;
  color: #1d4ed8;
}

.hint-line {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.45;
}

.cheat-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 14px;
}

.faces {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
  margin-bottom: 16px;
}

.faces.off {
  opacity: 0.45;
}

.face {
  height: 32px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-weight: 750;
  cursor: pointer;
}

.face.active {
  background: #0f172a;
  border-color: #0f172a;
  color: #fff;
}

.face:disabled {
  cursor: not-allowed;
}

.primary-btn.ghost {
  margin-top: 8px;
  background: transparent;
  color: #0f172a;
  border: 1px solid #cbd5e1;
  box-shadow: none;
}

.primary-btn.ghost:hover {
  background: #f8fafc;
  filter: none;
}
</style>
