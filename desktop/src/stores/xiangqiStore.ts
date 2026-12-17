import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  applyMove,
  chooseAiMove,
  createInitialGame,
  legalMovesFrom,
  type GameState,
  type Move,
  type Square,
  sameSquare,
} from '@/xiangqi'

export const useXiangqiStore = defineStore('xiangqi', () => {
  const game = ref<GameState>(createInitialGame())
  const selected = ref<Square | null>(null)
  const aiThinking = ref(false)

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
    return legalMovesFrom(game.value, selected.value).map((m) => m.to)
  })

  const statusText = computed(() => {
    const g = game.value
    if (g.result === 'checkmate') {
      return g.winner === 'red' ? '红方将死，你赢了' : '黑方将死，机器人赢了'
    }
    if (g.result === 'stalemate') {
      return g.winner === 'red' ? '黑方困毙，你赢了' : '红方困毙，机器人赢了'
    }
    if (g.result === 'draw') {
      return '三次重复局面，和棋'
    }
    if (aiThinking.value) {
      return '黑方思考中…'
    }
    if (g.inCheck) {
      return g.sideToMove === 'red' ? '红方被将军' : '黑方被将军'
    }
    return g.sideToMove === 'red' ? '轮到红方' : '轮到黑方'
  })

  function isLegalTarget(sq: Square): boolean {
    return legalTargets.value.some((t) => sameSquare(t, sq))
  }

  function clearSelection(): void {
    selected.value = null
  }

  function newGame(): void {
    game.value = createInitialGame()
    selected.value = null
    aiThinking.value = false
  }

  function playMove(move: Move): void {
    game.value = applyMove(game.value, move)
    selected.value = null
  }

  function scheduleAiMove(): void {
    if (game.value.result !== 'playing' || game.value.sideToMove !== 'black') {
      return
    }
    aiThinking.value = true
    window.setTimeout(() => {
      if (game.value.result !== 'playing' || game.value.sideToMove !== 'black') {
        aiThinking.value = false
        return
      }
      const move = chooseAiMove(game.value, 'black')
      if (move) {
        game.value = applyMove(game.value, move)
      }
      aiThinking.value = false
    }, 80)
  }

  function selectSquare(sq: Square): void {
    if (game.value.result !== 'playing' || aiThinking.value) {
      return
    }
    if (game.value.sideToMove !== 'red') {
      return
    }

    const piece = game.value.board[sq.rank][sq.file]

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
    lastMove,
    legalTargets,
    statusText,
    newGame,
    selectSquare,
    clearSelection,
    isLegalTarget,
  }
})
