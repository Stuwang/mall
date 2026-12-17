import {
  FINISHED,
  PLANES_PER_SIDE,
  isFinished,
  isInYard,
  isOnMainTrack,
  toGlobalCell,
} from './board'
import type { Color, FlyingGame, Plane, PlayerMode } from './types'
import { COLOR_INDEX, COLORS_BY_MODE, nextColor } from './types'

function clonePlanes(planes: Plane[]): Plane[] {
  return planes.map((p) => ({ ...p }))
}

export function createInitialGame(mode: PlayerMode = 2): FlyingGame {
  const colors = [...COLORS_BY_MODE[mode]]
  const planes: Plane[] = []
  for (const color of colors) {
    for (let id = 0; id < PLANES_PER_SIDE; id++) {
      planes.push({ id, color, progress: -1 })
    }
  }
  return {
    mode,
    colors,
    planes,
    turn: 'red',
    phase: 'rolling',
    dice: null,
    lastDice: null,
    winner: null,
  }
}

export function planeKey(plane: Pick<Plane, 'color' | 'id'>): number {
  return COLOR_INDEX[plane.color] * PLANES_PER_SIDE + plane.id
}

export function findPlane(game: FlyingGame, key: number): Plane | undefined {
  const colorIndex = Math.floor(key / PLANES_PER_SIDE)
  const id = key % PLANES_PER_SIDE
  const color = (Object.keys(COLOR_INDEX) as Color[]).find((c) => COLOR_INDEX[c] === colorIndex)
  if (!color) {
    return undefined
  }
  return game.planes.find((p) => p.color === color && p.id === id)
}

export function destinationProgress(progress: number, dice: number): number | null {
  if (isInYard(progress)) {
    return dice === 6 ? 0 : null
  }
  if (isFinished(progress)) {
    return null
  }
  const next = progress + dice
  if (next > FINISHED) {
    return null
  }
  return next
}

function capturesAt(game: FlyingGame, color: Color, nextProgress: number): Plane[] {
  if (!isOnMainTrack(nextProgress)) {
    return []
  }
  const cell = toGlobalCell(color, nextProgress)
  if (cell === null) {
    return []
  }
  return game.planes.filter((p) => {
    if (p.color === color || !isOnMainTrack(p.progress)) {
      return false
    }
    return toGlobalCell(p.color, p.progress) === cell
  })
}

export function legalPlaneIds(game: FlyingGame): number[] {
  if (game.phase !== 'moving' || game.dice === null || game.winner) {
    return []
  }
  const dice = game.dice
  return game.planes
    .filter(
      (plane) => plane.color === game.turn && destinationProgress(plane.progress, dice) !== null,
    )
    .map(planeKey)
}

export function movablePlanes(game: FlyingGame): Plane[] {
  const keys = new Set(legalPlaneIds(game))
  return game.planes.filter((p) => keys.has(planeKey(p)))
}

function afterNoMove(game: FlyingGame): FlyingGame {
  if (game.dice === 6) {
    return {
      ...game,
      phase: 'rolling',
      dice: null,
    }
  }
  return {
    ...game,
    phase: 'rolling',
    dice: null,
    turn: nextColor(game),
  }
}

function afterMove(game: FlyingGame): FlyingGame {
  if (game.winner) {
    return { ...game, phase: 'finished', dice: null }
  }
  if (game.lastDice === 6) {
    return {
      ...game,
      phase: 'rolling',
      dice: null,
    }
  }
  return {
    ...game,
    phase: 'rolling',
    dice: null,
    turn: nextColor(game),
  }
}

export function rollDice(game: FlyingGame, value?: number): FlyingGame {
  if (game.phase !== 'rolling' || game.winner) {
    throw new Error('cannot roll now')
  }
  const dice = value ?? 1 + Math.floor(Math.random() * 6)
  const rolled: FlyingGame = {
    ...game,
    planes: clonePlanes(game.planes),
    dice,
    lastDice: dice,
    phase: 'moving',
  }

  if (legalPlaneIds(rolled).length === 0) {
    return afterNoMove(rolled)
  }
  return rolled
}

export function applyMove(game: FlyingGame, key: number): FlyingGame {
  if (game.phase !== 'moving' || game.dice === null) {
    throw new Error('cannot move now')
  }
  if (!legalPlaneIds(game).includes(key)) {
    throw new Error('illegal plane')
  }
  const plane = findPlane(game, key)
  if (!plane) {
    throw new Error('plane not found')
  }

  const dest = destinationProgress(plane.progress, game.dice)
  if (dest === null) {
    throw new Error('bad destination')
  }

  const planes = clonePlanes(game.planes)
  for (const victim of capturesAt(game, plane.color, dest)) {
    const idx = planes.findIndex((p) => p.color === victim.color && p.id === victim.id)
    if (idx >= 0) {
      planes[idx] = { ...planes[idx], progress: -1 }
    }
  }

  const self = planes.findIndex((p) => p.color === plane.color && p.id === plane.id)
  planes[self] = { ...planes[self], progress: dest }

  const won =
    planes.filter((p) => p.color === plane.color && isFinished(p.progress)).length ===
    PLANES_PER_SIDE

  const next: FlyingGame = {
    ...game,
    planes,
    dice: null,
    winner: won ? plane.color : null,
  }

  return afterMove(next)
}

export function colorLabel(color: Color): string {
  switch (color) {
    case 'red':
      return '红方'
    case 'yellow':
      return '黄方'
    case 'blue':
      return '蓝方'
    case 'green':
      return '绿方'
  }
}

export function moveCaptures(game: FlyingGame, key: number): boolean {
  if (game.dice === null) {
    return false
  }
  const plane = findPlane(game, key)
  if (!plane) {
    return false
  }
  const dest = destinationProgress(plane.progress, game.dice)
  if (dest === null) {
    return false
  }
  return capturesAt(game, plane.color, dest).length > 0
}

/** 预览移动：不改回合，只算落点与吃子结果（动效用） */
export function previewMove(
  game: FlyingGame,
  key: number,
): { from: number; to: number; capturedKeys: number[] } | null {
  if (game.dice === null) {
    return null
  }
  const plane = findPlane(game, key)
  if (!plane) {
    return null
  }
  const to = destinationProgress(plane.progress, game.dice)
  if (to === null) {
    return null
  }
  return {
    from: plane.progress,
    to,
    capturedKeys: capturesAt(game, plane.color, to).map(planeKey),
  }
}
