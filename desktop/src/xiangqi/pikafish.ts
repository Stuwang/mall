import type { Move } from './move'
import {
  goCommand,
  moveFromUci,
  parseBestMove,
  positionCommand,
  type EngineLimits,
} from './uci'

export type EnginePhase = 'loading' | 'ready' | 'failed'

interface Handlers {
  onPhase: (phase: EnginePhase, detail: string) => void
}

interface Waiter {
  test: (line: string) => boolean
  resolve: (line: string) => void
  reject: (error: Error) => void
}

const ENGINE_BASE = `${import.meta.env.BASE_URL}engine/pikafish/`

function threadCount(): number {
  const cores = navigator.hardwareConcurrency || 2
  return Math.max(1, Math.min(4, cores - 1))
}

function assetUrl(name: string): string {
  return new URL(name, `${location.origin}${ENGINE_BASE}`).href
}

/**
 * 浏览器里的皮卡鱼。规则仍由 XiangqiGame 负责，这里只出着。
 * 页面必须跨源隔离，否则没有 SharedArrayBuffer，多线程 WASM 起不来。
 */
export class PikafishClient {
  private readonly handlers: Handlers
  private worker: Worker | null = null
  private waiter: Waiter | null = null
  private chain: Promise<void> = Promise.resolve()
  private searching = false
  private phase: EnginePhase = 'loading'
  private startPromise: Promise<void> | null = null

  constructor(handlers: Handlers) {
    this.handlers = handlers
  }

  start(): void {
    if (this.startPromise) {
      return
    }
    this.handlers.onPhase('loading', '正在启动皮卡鱼')
    this.startPromise = this.enqueue(() => this.boot()).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Pikafish boot failed', error)
      this.fail(message)
    })
  }

  /** 按当前限制选着。current 变 false 时丢弃结果，不落到棋盘上。 */
  choose(
    moves: readonly Move[],
    limits: EngineLimits,
    current: () => boolean,
  ): Promise<Move | null> {
    this.start()
    return this.enqueue(async () => {
      try {
        await this.startPromise
      } catch (error) {
        console.error('Pikafish unavailable', error)
        return null
      }
      if (!current() || this.phase !== 'ready' || !this.worker) {
        return null
      }
      this.send(positionCommand(moves))
      this.send(goCommand(limits))
      this.searching = true
      if (!current()) {
        this.send('stop')
      }
      const budget = limits.movetimeMs > 0 ? limits.movetimeMs + 20_000 : 90_000
      try {
        const line = await this.waitFor((text) => text.startsWith('bestmove '), budget)
        const uci = parseBestMove(line)
        return uci ? moveFromUci(uci) : null
      } catch (error) {
        if (this.phase === 'ready') {
          this.send('stop')
          await this.waitFor((text) => text.startsWith('bestmove '), 5_000).catch(
            (stopError: unknown) => {
              console.error('Pikafish stop failed', stopError)
            },
          )
        }
        throw error
      } finally {
        this.searching = false
      }
    })
  }

  /** 停掉正在进行的搜索。空闲时什么也不做。 */
  cancel(): void {
    if (this.searching && this.worker) {
      this.send('stop')
    }
  }

  private async boot(): Promise<void> {
    if (typeof crossOriginIsolated !== 'undefined' && !crossOriginIsolated) {
      throw new Error('页面没有跨源隔离，皮卡鱼无法启动')
    }
    const worker = new Worker(assetUrl('worker.js'))
    this.worker = worker
    worker.onmessage = (event: MessageEvent) => this.onMessage(event.data)
    worker.onerror = (event) => {
      console.error('Pikafish worker error', event.message)
      this.fail(event.message || '皮卡鱼线程出错')
      this.waiter?.reject(new Error(event.message || '皮卡鱼线程出错'))
      this.waiter = null
    }
    worker.postMessage({
      type: 'init',
      jsUrl: assetUrl('pikafish.js'),
      wasmUrl: assetUrl('pikafish.wasm'),
      netUrl: assetUrl('pikafish.nnue'),
    })
    await this.waitForReady()
    this.send('uci')
    await this.waitFor((line) => line === 'uciok', 30_000)
    this.send(`setoption name Threads value ${threadCount()}`)
    this.send('isready')
    await this.waitFor((line) => line === 'readyok', 30_000)
    this.phase = 'ready'
    this.handlers.onPhase('ready', '皮卡鱼已就绪')
  }

  private waitForReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('皮卡鱼启动超时'))
      }, 120_000)
      const previous = this.worker?.onmessage
      if (!this.worker) {
        window.clearTimeout(timer)
        reject(new Error('皮卡鱼线程没有创建'))
        return
      }
      this.worker.onmessage = (event: MessageEvent) => {
        const data = event.data as { type?: string; loaded?: number; total?: number; error?: string }
        if (data?.type === 'net-progress') {
          const loaded = data.loaded ?? 0
          const total = data.total ?? 0
          const detail =
            total > 0 ? `正在读入权重 ${Math.min(100, Math.round((loaded / total) * 100))}%` : '正在读入权重'
          this.handlers.onPhase('loading', detail)
          return
        }
        if (data?.type === 'ready') {
          window.clearTimeout(timer)
          if (previous) {
            this.worker!.onmessage = previous
          }
          resolve()
          return
        }
        if (data?.type === 'error') {
          window.clearTimeout(timer)
          reject(new Error(data.error || '皮卡鱼启动失败'))
        }
      }
    })
  }

  private onMessage(data: { type?: string; line?: string; error?: string }): void {
    if (data?.type === 'stderr' && data.line) {
      console.error('Pikafish', data.line)
      return
    }
    if (data?.type === 'error') {
      const message = data.error || '皮卡鱼出错'
      console.error('Pikafish', message)
      this.fail(message)
      this.waiter?.reject(new Error(message))
      this.waiter = null
      return
    }
    if (data?.type !== 'line' || !data.line) {
      return
    }
    for (const raw of data.line.split('\n')) {
      const line = raw.trim()
      if (!line) {
        continue
      }
      if (line.includes('CRITICAL ERROR')) {
        console.error('Pikafish', line)
        this.fail('皮卡鱼中断了这步计算')
        this.waiter?.reject(new Error(line))
        this.waiter = null
        return
      }
      if (this.waiter?.test(line)) {
        const waiter = this.waiter
        this.waiter = null
        waiter.resolve(line)
      }
    }
  }

  private waitFor(test: (line: string) => boolean, timeoutMs: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (this.waiter?.resolve === resolveWrap) {
          this.waiter = null
        }
        reject(new Error('皮卡鱼没有在时限内回应'))
      }, timeoutMs)
      const resolveWrap = (line: string) => {
        window.clearTimeout(timer)
        resolve(line)
      }
      this.waiter = {
        test,
        resolve: resolveWrap,
        reject: (error) => {
          window.clearTimeout(timer)
          reject(error)
        },
      }
    })
  }

  private send(command: string): void {
    this.worker?.postMessage({ type: 'command', command })
  }

  private fail(detail: string): void {
    if (this.phase === 'failed') {
      return
    }
    this.phase = 'failed'
    this.searching = false
    this.handlers.onPhase('failed', detail)
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.chain.then(task, task)
    this.chain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }
}
