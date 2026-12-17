import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  applyMove,
  chooseAiPlane,
  colorLabel,
  createInitialGame,
  isAiTurn,
  legalPlaneIds,
  planeKey,
  previewMove,
  progressSteps,
  rollDice,
  type Color,
  type FlyingGame,
  type PlayerMode,
} from '@/flying'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

const DICE_MS = 1100
const STEP_MS = 220
const CAPTURE_MS = 380
const THINK_MS = 650
const BETWEEN_MS = 520

export const useFlyingStore = defineStore('flying', () => {
  const game = ref<FlyingGame>(createInitialGame(2))
  const mode = ref<PlayerMode>(2)
  const busy = ref(false)
  const diceRolling = ref(false)
  /** 当前掷骰动画归属颜色 */
  const rollingColor = ref<Color | null>(null)
  /** 各方最近一次点数，显示在出生地骰子上 */
  const diceByColor = ref<Partial<Record<Color, number>>>({})
  const animProgress = ref<Record<number, number>>({})
  const movingKey = ref<number | null>(null)

  const statusText = computed(() => {
    const g = game.value
    if (g.winner) {
      return `${colorLabel(g.winner)}胜利！`
    }
    if (diceRolling.value && rollingColor.value) {
      return `${colorLabel(rollingColor.value)}掷骰中…`
    }
    if (movingKey.value !== null) {
      return `${colorLabel(g.turn)}走棋中…`
    }
    if (busy.value && isAiTurn(g)) {
      return `${colorLabel(g.turn)}思考中…`
    }
    if (g.phase === 'rolling') {
      return `${colorLabel(g.turn)}掷骰（空格）`
    }
    if (g.dice !== null) {
      return `${colorLabel(g.turn)}走子（${g.dice} 点）`
    }
    return `${colorLabel(g.turn)}行动`
  })

  const canRoll = computed(
    () =>
      !busy.value &&
      !game.value.winner &&
      game.value.turn === 'red' &&
      game.value.phase === 'rolling',
  )

  const canSelect = computed(
    () =>
      !busy.value &&
      !game.value.winner &&
      game.value.turn === 'red' &&
      game.value.phase === 'moving',
  )

  const movableKeys = computed(() => {
    if (game.value.phase !== 'moving' || game.value.dice === null || game.value.winner) {
      return [] as number[]
    }
    if (busy.value && game.value.turn === 'red') {
      return [] as number[]
    }
    if (game.value.turn !== 'red') {
      return [] as number[]
    }
    return legalPlaneIds(game.value)
  })

  function visualProgress(color: Color, id: number): number {
    const key = planeKey({ color, id })
    if (key in animProgress.value) {
      return animProgress.value[key]
    }
    const plane = game.value.planes.find((p) => p.color === color && p.id === id)
    return plane?.progress ?? -1
  }

  function setMode(next: PlayerMode): void {
    mode.value = next
    newGame(next)
  }

  function newGame(nextMode: PlayerMode = mode.value): void {
    mode.value = nextMode
    game.value = createInitialGame(nextMode)
    busy.value = false
    diceRolling.value = false
    rollingColor.value = null
    diceByColor.value = {}
    animProgress.value = {}
    movingKey.value = null
  }

  async function animateMove(key: number): Promise<void> {
    const preview = previewMove(game.value, key)
    if (!preview) {
      game.value = applyMove(game.value, key)
      return
    }

    movingKey.value = key
    const steps = progressSteps(preview.from, preview.to)
    for (const step of steps) {
      animProgress.value = { ...animProgress.value, [key]: step }
      await sleep(STEP_MS)
    }

    for (const ck of preview.capturedKeys) {
      animProgress.value = { ...animProgress.value, [ck]: -1 }
    }
    if (preview.capturedKeys.length) {
      await sleep(CAPTURE_MS)
    }

    game.value = applyMove(game.value, key)
    const nextAnim = { ...animProgress.value }
    delete nextAnim[key]
    for (const ck of preview.capturedKeys) {
      delete nextAnim[ck]
    }
    animProgress.value = nextAnim
    movingKey.value = null
  }

  async function maybeAutoMove(): Promise<boolean> {
    if (game.value.phase !== 'moving' || game.value.dice === null || game.value.winner) {
      return false
    }
    const ids = legalPlaneIds(game.value)
    if (ids.length !== 1) {
      return false
    }
    await sleep(380)
    await animateMove(ids[0])
    return true
  }

  async function rollFor(color: Color): Promise<void> {
    const value = 1 + Math.floor(Math.random() * 6)
    rollingColor.value = color
    diceRolling.value = true
    diceByColor.value = { ...diceByColor.value, [color]: value }
    await sleep(DICE_MS)
    diceRolling.value = false
    rollingColor.value = null
    game.value = rollDice(game.value, value)
  }

  async function runAiLoop(): Promise<void> {
    while (!game.value.winner && isAiTurn(game.value)) {
      busy.value = true
      if (game.value.phase === 'rolling') {
        await sleep(THINK_MS)
        await rollFor(game.value.turn)
        await sleep(BETWEEN_MS)
        if (await maybeAutoMove()) {
          await sleep(BETWEEN_MS)
        }
        continue
      }
      if (game.value.phase === 'moving') {
        const key = chooseAiPlane(game.value)
        if (key === null) {
          break
        }
        await sleep(THINK_MS)
        await animateMove(key)
        await sleep(BETWEEN_MS)
        continue
      }
      break
    }
    busy.value = false
  }

  async function afterHumanRollOrMove(): Promise<void> {
    if (isAiTurn(game.value) && !game.value.winner) {
      await runAiLoop()
    }
  }

  async function roll(): Promise<void> {
    if (!canRoll.value) {
      return
    }
    busy.value = true
    await rollFor('red')
    await sleep(280)
    const auto = await maybeAutoMove()
    busy.value = false
    if (auto || isAiTurn(game.value)) {
      await afterHumanRollOrMove()
    }
  }

  async function selectPlane(color: Color, id: number): Promise<void> {
    if (
      busy.value ||
      game.value.winner ||
      game.value.turn !== 'red' ||
      game.value.phase !== 'moving'
    ) {
      return
    }
    const key = planeKey({ color, id })
    if (!legalPlaneIds(game.value).includes(key)) {
      return
    }
    busy.value = true
    await animateMove(key)
    busy.value = false
    await afterHumanRollOrMove()
  }

  return {
    game,
    mode,
    busy,
    diceRolling,
    rollingColor,
    diceByColor,
    movingKey,
    statusText,
    canRoll,
    canSelect,
    movableKeys,
    visualProgress,
    setMode,
    newGame,
    roll,
    selectPlane,
  }
})
