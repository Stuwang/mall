/* 浏览器里的皮卡鱼。一次只执行一行 UCI。
 * 引擎是 GPL-3.0 的 Pikafish，WASM 构建来自
 * https://github.com/brianhliou/pikafish-wasm （v0.1.0）。
 *
 * init: { type: 'init', jsUrl, wasmUrl, netUrl }
 * command: { type: 'command', command }
 */

let command = null

async function fetchNet(url) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error('权重下载失败: ' + response.status)
  }
  const total = Number(response.headers.get('content-length')) || 0
  if (!response.body) {
    return new Uint8Array(await response.arrayBuffer())
  }
  const reader = response.body.getReader()
  const chunks = []
  let loaded = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    chunks.push(value)
    loaded += value.byteLength
    self.postMessage({ type: 'net-progress', loaded, total })
  }
  const bytes = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

self.addEventListener('message', async (event) => {
  const message = event.data
  if (message && message.type === 'init') {
    try {
      const netPromise = fetchNet(message.netUrl)
      importScripts(message.jsUrl)
      const factory = self.Pikafish
      if (typeof factory !== 'function') {
        throw new Error('没有找到 Pikafish 入口')
      }
      const module = await factory({
        locateFile: (file) => (file.endsWith('.wasm') ? message.wasmUrl : file),
        mainScriptUrlOrBlob: message.jsUrl,
        print: (line) => self.postMessage({ type: 'line', line: String(line) }),
        printErr: (line) => self.postMessage({ type: 'stderr', line: String(line) }),
      })
      const net = await netPromise
      module.FS.writeFile('/pikafish.nnue', net)
      const initialize = module.cwrap('pikafish_initialize', null, [])
      command = module.cwrap('pikafish_command', null, ['string'])
      initialize()
      self.postMessage({ type: 'ready' })
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error),
      })
    }
    return
  }

  if (message && message.type === 'command' && typeof message.command === 'string') {
    if (!command) {
      self.postMessage({ type: 'error', error: '皮卡鱼还没准备好' })
      return
    }
    try {
      command(message.command)
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }
})
