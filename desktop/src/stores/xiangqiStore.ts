import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { XiangqiAi, XiangqiGame, sameSquare, type Move, type Square } from '@/xiangqi'
import { sameMove } from '@/xiangqi/move'
import { PikafishClient, type EnginePhase } from '@/xiangqi/pikafish'
import { DEFAULT_LIMITS, type EngineLimits } from '@/xiangqi/uci'

const LIMITS_KEY = 'xiangqi-pikafish-limits'
const fallbackAi = new XiangqiAi()

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) {
    return fallback
  }
  return Math.min(max, Math.max(min, Math.round(number)))
}

function loadLimits(): EngineLimits {
  const saved = localStorage.getItem(LIMITS_KEY)
  if (!saved) {
    return { ...DEFAULT_LIMITS }
  }
  try {
    const raw = JSON.parse(saved) as Partial<EngineLimits>
    return {
      depth: clamp(raw.depth, 0, 20, DEFAULT_LIMITS.depth),
      movetimeMs: clamp(raw.movetimeMs, 0, 5000, DEFAULT_LIMITS.movetimeMs),
      nodes: clamp(raw.nodes, 0, 2_000_000, DEFAULT_LIMITS.nodes),
    }
  } catch (error) {
    console.error('Xiangqi limits ignored', error)
    return { ...DEFAULT_LIMITS }
  }
}

export const useXiangqiStore = defineStore('xiangqi', () => {
  const game = shallowRef(XiangqiGame.start())
  const selected = ref<Square | null>(null)
  const aiThinking = ref(false)
  const limits = ref<EngineLimits>(loadLimits())
  const enginePhase = ref<EnginePhase>('loading')
  const engineDetail = ref('正在启动皮卡鱼')
  let request = 0

  const engine = new PikafishClient({
    onPhase(phase, detail) {
      enginePhase.value = phase
      engineDetail.value = detail
    },
  })
  engine.start()

  watch(
    limits,
    (value) => {
      localStorage.setItem(LIMITS_KEY, JSON.stringify(value))
    },
    { deep: true },
  )

  const lastMove = computed(() => {
    const moves = game.value.moves
    return moves.length > 0 ? moves[moves.length - 1] : null
  })

  const legalTargets = computed(() => {
    if (!selected.value || game.value.result !== 'playing') {
      return [] as Square[]
    }
    if (game.value.sideToMove !== 'red' || aiThinking.value) {
      return [] as Square[]
    }
    return game.value.legalMovesFrom(selected.value).map((move) => move.to)
  })

  const statusText = computed(() => {
    const current = game.value
    if (current.result === 'checkmate') {
      return current.winner === 'red' ? '红方将死，你赢了' : '黑方将死，机器人赢了'
    }
    if (current.result === 'stalemate') {
      return current.winner === 'red' ? '黑方困毙，你赢了' : '红方困毙，机器人赢了'
    }
    if (current.result === 'draw') {
      return '三次重复局面，和棋'
    }
    if (aiThinking.value) {
      if (enginePhase.value === 'loading') {
        return engineDetail.value
      }
      if (enginePhase.value === 'failed') {
        return '本地机器人思考中…'
      }
      return '黑方思考中…'
    }
    if (current.inCheck) {
      return current.sideToMove === 'red' ? '红方被将军' : '黑方被将军'
    }
    return current.sideToMove === 'red' ? '轮到红方' : '轮到黑方'
  })

  function isLegalTarget(sq: Square): boolean {
    return legalTargets.value.some((target) => sameSquare(target, sq))
  }

  function clearSelection(): void {
    selected.value = null
  }

  function newGame(): void {
    request += 1
    engine.cancel()
    game.value = XiangqiGame.start()
    selected.value = null
    aiThinking.value = false
  }

  function playMove(move: Move): void {
    game.value = game.value.play(move)
    selected.value = null
  }

  function playEngineMove(move: Move | null): void {
    if (game.value.result !== 'playing' || game.value.sideToMove !== 'black') {
      return
    }
    const legal = move ? game.value.legalMoves().find((item) => sameMove(item, move)) : undefined
    if (move && !legal) {
      console.error('Pikafish move rejected', move)
    }
    const chosen = legal ?? fallbackAi.choose(game.value, 'black')
    if (chosen) {
      game.value = game.value.play(chosen)
    }
  }

  function scheduleAiMove(): void {
    if (game.value.result !== 'playing' || game.value.sideToMove !== 'black') {
      return
    }
    const mine = ++request
    const moves = game.value.moves
    const currentLimits = { ...limits.value }
    aiThinking.value = true
    void engine
      .choose(moves, currentLimits, () => mine === request)
      .then((move) => {
        if (mine !== request) {
          return
        }
        if (game.value.result !== 'playing' || game.value.sideToMove !== 'black') {
          aiThinking.value = false
          return
        }
        if (!move && enginePhase.value !== 'failed') {
          console.error('Pikafish returned no move')
        }
        playEngineMove(move)
        aiThinking.value = false
      })
      .catch((error: unknown) => {
        console.error('Pikafish choose failed', error)
        if (mine !== request) {
          return
        }
        playEngineMove(null)
        aiThinking.value = false
      })
  }

  function selectSquare(sq: Square): void {
    if (game.value.result !== 'playing' || aiThinking.value) {
      return
    }
    if (game.value.sideToMove !== 'red') {
      return
    }

    const piece = game.value.board.at(sq)

    if (selected.value && isLegalTarget(sq)) {
      playMove({ from: selected.value, to: sq })
      scheduleAiMove()
      return
    }

    if (piece && piece.side === 'red') {
      if (selected.value && sameSquare(selected.value, sq)) {
        clearSelection()
        return
      }
      selected.value = sq
      return
    }

    clearSelection()
  }

  return {
    game,
    selected,
    aiThinking,
    limits,
    enginePhase,
    engineDetail,
    lastMove,
    legalTargets,
    statusText,
    newGame,
    selectSquare,
    clearSelection,
    isLegalTarget,
  }
})
