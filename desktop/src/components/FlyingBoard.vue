<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import Dice3D from '@/components/Dice3D.vue'
import { useFlyingStore } from '@/stores/flyingStore'
import {
  BOARD_SIZE,
  COLOR_HEX,
  COLOR_ORDER,
  START_INDEX,
  isFinished,
  isInHome,
  isOnMainTrack,
  crossCorridorCells,
  diceAnchor,
  finishCenter,
  highlightCellsFor,
  homeCellCenters,
  planeGridPos,
  planeKey,
  stackOffset,
  toGlobalCell,
  trackCellCenters,
  yardArea,
  type Color,
} from '@/flying'

const store = useFlyingStore()
const { game, movableKeys, movingKey, diceByColor, diceRolling, rollingColor } = storeToRefs(store)

const unit = 44
const pad = 56
const size = pad * 2 + unit * (BOARD_SIZE - 1)

const track = trackCellCenters()

function toPx(p: { x: number; y: number }): { left: number; top: number } {
  return {
    left: pad + p.x * unit,
    top: pad + p.y * unit,
  }
}

const corridor = computed(() =>
  crossCorridorCells().map((c) => ({
    key: `${c.x}-${c.y}`,
    ...toPx(c),
    x: c.x,
    y: c.y,
  })),
)

const trackMeta = computed(() =>
  track.map((c, i) => {
    const startColor = (Object.keys(START_INDEX) as Color[]).find(
      (color) => START_INDEX[color] === i,
    )
    return {
      i,
      ...toPx(c),
      startColor: startColor && game.value.colors.includes(startColor) ? startColor : null,
    }
  }),
)

const turnHighlights = computed(() => {
  const set = new Set(highlightCellsFor(game.value.turn).map((c) => `${c.x},${c.y}`))
  return set
})

const bases = computed(() =>
  COLOR_ORDER.map((color) => {
    const a = yardArea(color)
    return {
      color,
      active: game.value.colors.includes(color),
      turn: game.value.turn === color,
      left: pad + a.x * unit,
      top: pad + a.y * unit,
      width: a.w * unit,
      height: a.h * unit,
    }
  }),
)

const homeCells = computed(() =>
  COLOR_ORDER.flatMap((color) =>
    homeCellCenters(color).map((c, idx) => ({
      key: `${color}-${idx}`,
      color,
      active: game.value.colors.includes(color),
      highlight: turnHighlights.value.has(`${c.x},${c.y}`),
      ...toPx(c),
    })),
  ),
)

const finish = computed(() => toPx(finishCenter()))

const dicePads = computed(() =>
  COLOR_ORDER.filter((c) => game.value.colors.includes(c)).map((color) => {
    const a = diceAnchor(color)
    const pos = toPx(a)
    return {
      color,
      left: pos.left,
      top: pos.top,
      value: diceByColor.value[color] ?? null,
      rolling: diceRolling.value && rollingColor.value === color,
      turn: game.value.turn === color,
    }
  }),
)

type PieceView = {
  key: number
  color: Color
  id: number
  progress: number
  left: number
  top: number
  scale: number
  movable: boolean
  moving: boolean
  done: boolean
  z: number
}

const pieces = computed((): PieceView[] => {
  const raw = game.value.planes.map((plane) => {
    const progress = store.visualProgress(plane.color, plane.id)
    const gridPos = planeGridPos(plane.color, progress, plane.id)
    const key = planeKey(plane)
    let stackKey = `yard:${plane.color}:${plane.id}`
    if (isOnMainTrack(progress)) {
      const cell = toGlobalCell(plane.color, progress)
      stackKey = `track:${cell}`
    } else if (isInHome(progress)) {
      stackKey = `home:${plane.color}:${progress}`
    } else if (isFinished(progress)) {
      stackKey = `done:${plane.color}`
    }
    return { plane, progress, gridPos, key, stackKey }
  })

  const groups = new Map<string, typeof raw>()
  for (const item of raw) {
    const list = groups.get(item.stackKey) ?? []
    list.push(item)
    groups.set(item.stackKey, list)
  }

  const out: PieceView[] = []
  for (const group of groups.values()) {
    group.forEach((item, index) => {
      const off = stackOffset(index, group.length)
      const pos = toPx({
        x: item.gridPos.x + off.dx,
        y: item.gridPos.y + off.dy,
      })
      out.push({
        key: item.key,
        color: item.plane.color,
        id: item.plane.id,
        progress: item.progress,
        left: pos.left,
        top: pos.top,
        scale: off.scale,
        movable: movableKeys.value.includes(item.key),
        moving: movingKey.value === item.key,
        done: isFinished(item.progress),
        z: movingKey.value === item.key ? 40 : 10 + index,
      })
    })
  }
  return out
})

function onPieceClick(color: Color, id: number): void {
  void store.selectPlane(color, id)
}

const cell = unit * 0.92
</script>

<template>
  <div class="board" :style="{ width: `${size}px`, height: `${size}px` }">
    <div class="felt" />

    <!-- 四角基地 -->
    <div
      v-for="b in bases"
      :key="b.color"
      class="base"
      :class="[b.color, { inactive: !b.active, turn: b.turn && b.active }]"
      :style="{
        left: `${b.left}px`,
        top: `${b.top}px`,
        width: `${b.width}px`,
        height: `${b.height}px`,
      }"
    >
      <div class="base-inner">
        <span class="base-label">{{
          b.color === 'red' ? '红' : b.color === 'yellow' ? '黄' : b.color === 'blue' ? '蓝' : '绿'
        }}</span>
      </div>
    </div>

    <!-- 十字走廊方格 -->
    <div
      v-for="c in corridor"
      :key="c.key"
      class="cell corridor"
      :class="{ highlight: turnHighlights.has(`${c.x},${c.y}`) }"
      :style="{
        left: `${c.left}px`,
        top: `${c.top}px`,
        width: `${cell}px`,
        height: `${cell}px`,
      }"
    />

    <!-- 起飞格强调 -->
    <div
      v-for="t in trackMeta.filter((x) => x.startColor)"
      :key="`start-${t.i}`"
      class="cell start"
      :class="[t.startColor, { highlight: turnHighlights.has(`${track[t.i].x},${track[t.i].y}`) }]"
      :style="{
        left: `${t.left}px`,
        top: `${t.top}px`,
        width: `${cell}px`,
        height: `${cell}px`,
      }"
    />

    <!-- 冲刺道 -->
    <div
      v-for="h in homeCells"
      :key="h.key"
      class="cell home"
      :class="[h.color, { inactive: !h.active, highlight: h.highlight }]"
      :style="{
        left: `${h.left}px`,
        top: `${h.top}px`,
        width: `${cell}px`,
        height: `${cell}px`,
      }"
    />

    <div
      class="finish"
      :style="{
        left: `${finish.left}px`,
        top: `${finish.top}px`,
        width: `${unit * 2.4}px`,
        height: `${unit * 2.4}px`,
      }"
    >
      <span>终点</span>
    </div>

    <!-- 各方骰子：四架起始棋子的正中间 -->
    <div
      v-for="d in dicePads"
      :key="`dice-${d.color}`"
      class="dice-pad"
      :class="[d.color, { turn: d.turn, rolling: d.rolling }]"
      :style="{ left: `${d.left}px`, top: `${d.top}px` }"
    >
      <Dice3D :value="d.value" :rolling="d.rolling" />
    </div>

    <button
      v-for="p in pieces"
      :key="p.key"
      type="button"
      class="piece"
      :class="[p.color, { movable: p.movable, moving: p.moving, done: p.done }]"
      :style="{
        left: `${p.left}px`,
        top: `${p.top}px`,
        zIndex: p.z,
        '--piece': COLOR_HEX[p.color],
        '--scale': String(p.scale),
      }"
      :disabled="!p.movable"
      @click="onPieceClick(p.color, p.id)"
    >
      <span class="stamp">
        <span class="stamp-rim" />
        <span class="stamp-body">
          <span class="stamp-face">{{ p.id + 1 }}</span>
        </span>
        <span class="stamp-shadow" />
      </span>
    </button>
  </div>
</template>

<style scoped>
.board {
  position: relative;
  margin: 0 auto;
  border-radius: 22px;
  overflow: visible;
  user-select: none;
}

.felt {
  position: absolute;
  inset: 0;
  border-radius: 22px;
  background:
    radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.08), transparent 42%),
    linear-gradient(160deg, #15803d 0%, #166534 35%, #14532d 70%, #052e16 100%);
  box-shadow:
    inset 0 0 0 3px rgba(255, 255, 255, 0.12),
    0 22px 44px rgba(0, 0, 0, 0.3);
}

.base {
  position: absolute;
  border-radius: 16px;
  padding: 8px;
  box-sizing: border-box;
  border: 2px solid rgba(255, 255, 255, 0.35);
  transition:
    box-shadow 0.25s ease,
    filter 0.25s ease;
}

.base-inner {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  border: 2px dashed rgba(255, 255, 255, 0.35);
  display: grid;
  place-items: center;
}

.base.red {
  background: linear-gradient(160deg, #fecaca, #f87171 55%, #dc2626);
}
.base.yellow {
  background: linear-gradient(160deg, #fef08a, #facc15 55%, #ca8a04);
}
.base.blue {
  background: linear-gradient(160deg, #bfdbfe, #60a5fa 55%, #2563eb);
}
.base.green {
  background: linear-gradient(160deg, #bbf7d0, #4ade80 55%, #16a34a);
}

.base.inactive {
  opacity: 0.22;
  filter: grayscale(0.45);
}

.base.turn {
  box-shadow:
    0 0 0 3px rgba(250, 204, 21, 0.85),
    0 0 24px rgba(250, 204, 21, 0.45);
}

.base-label {
  font-size: 22px;
  font-weight: 800;
  color: rgba(15, 23, 42, 0.45);
}

.cell {
  position: absolute;
  border-radius: 6px;
  transform: translate(-50%, -50%);
  box-sizing: border-box;
  border: 1.5px solid rgba(15, 23, 42, 0.2);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    0 1px 2px rgba(0, 0, 0, 0.12);
}

.cell.corridor {
  background: linear-gradient(180deg, #fffdf6 0%, #f0e2c4 100%);
}

.cell.corridor.highlight {
  background: linear-gradient(180deg, #fef9c3 0%, #fde68a 100%);
  border-color: #ca8a04;
  box-shadow:
    0 0 0 2px rgba(250, 204, 21, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.cell.start {
  z-index: 2;
}
.cell.start.red {
  background: linear-gradient(180deg, #fecaca, #ef4444);
  border-color: #991b1b;
}
.cell.start.yellow {
  background: linear-gradient(180deg, #fef08a, #eab308);
  border-color: #854d0e;
}
.cell.start.blue {
  background: linear-gradient(180deg, #bfdbfe, #3b82f6);
  border-color: #1e40af;
}
.cell.start.green {
  background: linear-gradient(180deg, #bbf7d0, #22c55e);
  border-color: #166534;
}

.cell.home.red {
  background: rgba(239, 68, 68, 0.88);
}
.cell.home.yellow {
  background: rgba(234, 179, 8, 0.88);
}
.cell.home.blue {
  background: rgba(59, 130, 246, 0.88);
}
.cell.home.green {
  background: rgba(34, 197, 94, 0.88);
}
.cell.home.inactive {
  opacity: 0.22;
}
.cell.home.highlight,
.cell.start.highlight {
  box-shadow:
    0 0 0 2px rgba(250, 204, 21, 0.75),
    0 0 14px rgba(250, 204, 21, 0.45);
}

.finish {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 18px;
  display: grid;
  place-items: center;
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
  background: conic-gradient(from 45deg, #f87171, #facc15, #60a5fa, #4ade80, #f87171);
  box-shadow:
    inset 0 0 0 5px rgba(255, 255, 255, 0.78),
    0 8px 18px rgba(0, 0, 0, 0.28);
  z-index: 3;
}

.dice-pad {
  position: absolute;
  transform: translate(-50%, -50%) scale(0.62);
  transform-origin: center;
  z-index: 4;
  padding: 4px 6px 0;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.12);
  opacity: 0.72;
  transition:
    opacity 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.dice-pad.turn,
.dice-pad.rolling {
  opacity: 1;
  background: rgba(15, 23, 42, 0.42);
  box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.65);
}

.piece {
  position: absolute;
  width: 40px;
  height: 40px;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  transform: translate(-50%, -62%) scale(var(--scale, 1));
  cursor: default;
  transition:
    left 0.2s linear,
    top 0.2s linear,
    transform 0.18s ease;
}

.piece.movable {
  cursor: pointer;
}

.piece.moving {
  filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.9));
}

.stamp {
  position: relative;
  width: 34px;
  height: 34px;
  display: block;
  transform-style: preserve-3d;
}

.stamp-shadow {
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: -4px;
  height: 10px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.35);
  filter: blur(2px);
  transform: translateZ(-2px);
}

.stamp-body {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--piece) 88%, #fff) 0%,
    var(--piece) 42%,
    color-mix(in srgb, var(--piece) 55%, #000) 100%
  );
  box-shadow:
    0 10px 0 color-mix(in srgb, var(--piece) 40%, #000),
    0 12px 14px rgba(0, 0, 0, 0.35);
  transform: translateZ(0);
}

.stamp-rim {
  position: absolute;
  inset: 2px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.35);
  box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.18);
  z-index: 2;
  pointer-events: none;
}

.stamp-face {
  position: absolute;
  inset: 5px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.45);
  background:
    radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.42), transparent 40%),
    radial-gradient(circle at 50% 60%, transparent 40%, rgba(0, 0, 0, 0.18));
  border: 1px solid rgba(255, 255, 255, 0.2);
  z-index: 3;
}

.piece.movable .stamp-body {
  outline: 2px solid #fbbf24;
  outline-offset: 3px;
  animation: stampPulse 1s ease-in-out infinite;
}

@keyframes stampPulse {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}

.piece:disabled {
  opacity: 1;
}
</style>
