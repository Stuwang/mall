import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { XiangqiAi, XiangqiGame, sameSquare, type Move, type Square } from '@/xiangqi'

const ai = new XiangqiAi()

export const useXiangqiStore = defineStore('xiangqi', () => {
  // 走子总是换成新的对局对象，不需要把类实例做成深层响应式。
  const game = shallowRef(XiangqiGame.start())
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
    game.value = XiangqiGame.start()
    selected.value = null
    aiThinking.value = false
  }

  function playMove(move: Move): void {
    game.value = game.value.play(move)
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
      const move = ai.choose(game.value, 'black')
      if (move) {
        game.value = game.value.play(move)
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
    lastMove,
    legalTargets,
    statusText,
    newGame,
    selectSquare,
    clearSelection,
    isLegalTarget,
  }
})
