import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/engine/pikafish')

/** 与 pikafish-wasm v0.1.0 钉死的引擎、权重成对。权重架构对不上时引擎会直接退出。 */
const files = [
  {
    name: 'pikafish.js',
    url: 'https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.js',
    sha256: '17bc398028450c4c56df27812324cca8e5af9e2c86662f4a0d7f5b328270df3a',
  },
  {
    name: 'pikafish.wasm',
    url: 'https://github.com/brianhliou/pikafish-wasm/releases/download/v0.1.0/pikafish.wasm',
    sha256: 'b437f89ca16a1ff9181878813d1991f60b22067dca6b3feb79a26033224a83b1',
  },
  {
    name: 'pikafish.nnue',
    url: 'https://huggingface.co/123456Lynguyen/pikafish-engine/resolve/main/pikafish.nnue',
    sha256: '7d13d73569a9b571ba0eb20cf1596247bc2a42738967e61afef6482b231e900e',
  },
]

async function sha256(file) {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

async function existingHash(file) {
  try {
    await access(file)
  } catch {
    return ''
  }
  return sha256(file)
}

async function download(url, file) {
  const response = await fetch(url, { redirect: 'follow' })
  if (!response.ok) {
    throw new Error(`下载失败 ${response.status} ${url}`)
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  const part = `${file}.part`
  await writeFile(part, bytes)
  await rename(part, file)
}

await mkdir(root, { recursive: true })

for (const item of files) {
  const file = path.join(root, item.name)
  const current = await existingHash(file)
  if (current === item.sha256) {
    console.log(`${item.name} 已存在`)
    continue
  }
  console.log(`下载 ${item.name}`)
  await download(item.url, file)
  const actual = await sha256(file)
  if (actual !== item.sha256) {
    await rm(file, { force: true })
    throw new Error(`${item.name} 校验失败，得到 ${actual}`)
  }
  console.log(`${item.name} 校验通过`)
}
