<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useXiangqiStore } from '@/stores/xiangqiStore'
import { FILES, RANKS, pieceLabel, sameSquare } from '@/xiangqi'

const store = useXiangqiStore()
const { game, selected, lastMove, legalTargets } = storeToRefs(store)

const cell = 56
const pad = 32
const width = pad * 2 + cell * (FILES - 1)
const height = pad * 2 + cell * (RANKS - 1)
const hitRadius = cell * 0.42

function point(file: number, rank: number): { x: number; y: number } {
  return {
    x: pad + file * cell,
    y: pad + (RANKS - 1 - rank) * cell,
  }
}

const gridLines = computed(() => {
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
  for (let rank = 0; rank < RANKS; rank++) {
    const y = point(0, rank).y
    lines.push({ x1: pad, y1: y, x2: pad + cell * (FILES - 1), y2: y })
  }
  for (let file = 1; file < FILES - 1; file++) {
    const x = point(file, 0).x
    lines.push({ x1: x, y1: point(file, 0).y, x2: x, y2: point(file, 4).y })
    lines.push({ x1: x, y1: point(file, 5).y, x2: x, y2: point(file, 9).y })
  }
  lines.push({
    x1: pad,
    y1: point(0, 0).y,
    x2: pad,
    y2: point(0, 9).y,
  })
  lines.push({
    x1: pad + cell * (FILES - 1),
    y1: point(8, 0).y,
    x2: pad + cell * (FILES - 1),
    y2: point(8, 9).y,
  })
  return lines
})

const palaceLines = computed(() => [
  { a: point(3, 0), b: point(5, 2) },
  { a: point(5, 0), b: point(3, 2) },
  { a: point(3, 7), b: point(5, 9) },
  { a: point(5, 7), b: point(3, 9) },
])

const riverLabel = computed(() => {
  const y = (point(0, 4).y + point(0, 5).y) / 2
  return { y, leftX: pad + cell * 1.5, rightX: pad + cell * 6.5 }
})

const squares = computed(() => {
  const list: Array<{ file: number; rank: number; x: number; y: number }> = []
  for (let rank = 0; rank < RANKS; rank++) {
    for (let file = 0; file < FILES; file++) {
      const { x, y } = point(file, rank)
      list.push({ file, rank, x, y })
    }
  }
  return list
})

const pieces = computed(() => {
  const list: Array<{
    key: string
    file: number
    rank: number
    label: string
    side: 'red' | 'black'
    x: number
    y: number
  }> = []
  for (let rank = 0; rank < RANKS; rank++) {
    for (let file = 0; file < FILES; file++) {
      const piece = game.value.board.cell(rank, file)
      if (!piece) {
        continue
      }
      const { x, y } = point(file, rank)
      list.push({
        key: `${file}-${rank}-${piece.side}-${piece.kind}`,
        file,
        rank,
        label: pieceLabel(piece),
        side: piece.side,
        x,
        y,
      })
    }
  }
  return list
})

function isSelected(file: number, rank: number): boolean {
  return !!selected.value && selected.value.file === file && selected.value.rank === rank
}

function isLast(file: number, rank: number): boolean {
  const m = lastMove.value
  if (!m) {
    return false
  }
  return sameSquare(m.from, { file, rank }) || sameSquare(m.to, { file, rank })
}

function onPointClick(file: number, rank: number): void {
  store.selectSquare({ file, rank })
}
</script>

<template>
  <svg class="board" :viewBox="`0 0 ${width} ${height}`" role="img" aria-label="中国象棋棋盘">
    <defs>
      <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f6e2b8" />
        <stop offset="45%" stop-color="#e7c789" />
        <stop offset="100%" stop-color="#d7b06a" />
      </linearGradient>
      <radialGradient id="pieceGlow" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#fffdf6" />
        <stop offset="70%" stop-color="#f4ead2" />
        <stop offset="100%" stop-color="#e8d7b0" />
      </radialGradient>
      <filter id="softShadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity="0.28" />
      </filter>
    </defs>

    <rect class="board-bg" x="0" y="0" :width="width" :height="height" rx="14" fill="url(#wood)" />
    <rect class="board-frame" :x="10" :y="10" :width="width - 20" :height="height - 20" rx="10" />

    <g class="grid">
      <line
        v-for="(line, i) in gridLines"
        :key="`g-${i}`"
        :x1="line.x1"
        :y1="line.y1"
        :x2="line.x2"
        :y2="line.y2"
      />
      <line
        v-for="(line, i) in palaceLines"
        :key="`p-${i}`"
        :x1="line.a.x"
        :y1="line.a.y"
        :x2="line.b.x"
        :y2="line.b.y"
      />
    </g>

    <text class="river" :x="riverLabel.leftX" :y="riverLabel.y">楚 河</text>
    <text class="river" :x="riverLabel.rightX" :y="riverLabel.y">汉 界</text>

    <circle
      v-for="m in lastMove ? [lastMove.from, lastMove.to] : []"
      :key="`last-${m.file}-${m.rank}`"
      class="mark last"
      :cx="point(m.file, m.rank).x"
      :cy="point(m.file, m.rank).y"
      :r="hitRadius"
    />

    <circle
      v-if="selected"
      class="mark selected"
      :cx="point(selected.file, selected.rank).x"
      :cy="point(selected.file, selected.rank).y"
      :r="hitRadius"
    />

    <circle
      v-for="t in legalTargets"
      :key="`t-${t.file}-${t.rank}`"
      class="mark target"
      :class="{ capture: !!game.board.cell(t.rank, t.file) }"
      :cx="point(t.file, t.rank).x"
      :cy="point(t.file, t.rank).y"
      :r="game.board.cell(t.rank, t.file) ? hitRadius : 7"
    />

    <circle
      v-for="sq in squares"
      :key="`hit-${sq.file}-${sq.rank}`"
      class="hit"
      :cx="sq.x"
      :cy="sq.y"
      :r="hitRadius"
      @click="onPointClick(sq.file, sq.rank)"
    />

    <g
      v-for="p in pieces"
      :key="p.key"
      class="piece"
      :class="[p.side, { selected: isSelected(p.file, p.rank), last: isLast(p.file, p.rank) }]"
      filter="url(#softShadow)"
      @click.stop="onPointClick(p.file, p.rank)"
    >
      <circle class="piece-disk" :cx="p.x" :cy="p.y" :r="hitRadius" fill="url(#pieceGlow)" />
      <circle class="piece-ring" :cx="p.x" :cy="p.y" :r="hitRadius - 3.5" />
      <text :x="p.x" :y="p.y">{{ p.label }}</text>
    </g>
  </svg>
</template>

<style scoped>
.board {
  width: min(100%, 540px);
  height: auto;
  display: block;
  user-select: none;
}

.board-frame {
  fill: none;
  stroke: rgba(92, 59, 30, 0.35);
  stroke-width: 2;
}

.grid line {
  stroke: #5b3414;
  stroke-width: 1.6;
  fill: none;
  opacity: 0.88;
}

.river {
  fill: #7a4a1e;
  font-size: 24px;
  font-family: 'KaiTi', 'STKaiti', 'Songti SC', serif;
  text-anchor: middle;
  dominant-baseline: middle;
  letter-spacing: 0.28em;
  opacity: 0.72;
  pointer-events: none;
}

.mark {
  pointer-events: none;
}

.mark.last {
  fill: rgba(59, 130, 246, 0.2);
}

.mark.selected {
  fill: rgba(250, 204, 21, 0.32);
  stroke: #ca8a04;
  stroke-width: 2.4;
}

.mark.target {
  fill: rgba(34, 197, 94, 0.62);
}

.mark.target.capture {
  fill: transparent;
  stroke: rgba(22, 163, 74, 0.95);
  stroke-width: 3;
}

.piece {
  cursor: pointer;
}

.piece-disk {
  stroke: #4a2a0a;
  stroke-width: 2.2;
}

.piece-ring {
  fill: none;
  stroke: rgba(74, 42, 10, 0.28);
  stroke-width: 1.4;
  pointer-events: none;
}

.piece.red text {
  fill: #c41e3a;
}

.piece.black text {
  fill: #171717;
}

.piece text {
  font-size: 23px;
  font-family: 'KaiTi', 'STKaiti', 'Songti SC', serif;
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
}

.hit {
  fill: transparent;
  cursor: pointer;
}
</style>
