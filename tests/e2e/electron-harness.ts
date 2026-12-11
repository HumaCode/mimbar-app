/**
 * Harness e2e tanpa dependensi tambahan: menjalankan build Electron asli dengan
 * `--remote-debugging-port`, lalu mengendalikan jendelanya lewat Chrome DevTools Protocol
 * memakai WebSocket bawaan Node.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const require = createRequire(import.meta.url)
const electronBinary = require('electron') as unknown as string
const ROOT = resolve(__dirname, '../..')

interface Target {
  id: string
  type: string
  url: string
  webSocketDebuggerUrl: string
}

export class Page {
  private seq = 0
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()

  private constructor(
    private readonly ws: WebSocket,
    readonly url: string,
  ) {
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data)) as {
        id?: number
        result?: unknown
        error?: { message: string }
      }
      if (msg.id === undefined) return
      const waiter = this.pending.get(msg.id)
      if (!waiter) return
      this.pending.delete(msg.id)
      if (msg.error) waiter.reject(new Error(msg.error.message))
      else waiter.resolve(msg.result)
    })
  }

  static async connect(target: Target): Promise<Page> {
    const ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise<void>((ok, fail) => {
      ws.addEventListener('open', () => ok(), { once: true })
      ws.addEventListener('error', () => fail(new Error('CDP gagal terhubung')), { once: true })
    })
    return new Page(ws, target.url)
  }

  send<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = ++this.seq
    this.ws.send(JSON.stringify({ id, method, params }))
    return new Promise<T>((ok, fail) => {
      this.pending.set(id, { resolve: ok as (v: unknown) => void, reject: fail })
    })
  }

  /** Menjalankan ekspresi di halaman (boleh async) dan mengembalikan nilainya. */
  async eval<T = unknown>(expression: string): Promise<T> {
    const result = await this.send<{
      result: { value?: T }
      exceptionDetails?: { exception?: { description?: string }; text: string }
    }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ?? result.exceptionDetails.text,
      )
    }
    return result.result.value as T
  }

  /** Menunggu sampai ekspresi bernilai truthy. */
  async waitFor<T = unknown>(expression: string, timeoutMs = 15_000): Promise<T> {
    const started = Date.now()
    let lastError: unknown
    while (Date.now() - started < timeoutMs) {
      try {
        const value = await this.eval<T>(expression)
        if (value) return value
      } catch (error) {
        lastError = error
      }
      await delay(150)
    }
    throw new Error(`Timeout menunggu: ${expression}${lastError ? ` (${String(lastError)})` : ''}`)
  }

  /** Klik tombol terlihat berdasarkan teks/aria-label (persis dulu, lalu yang memuat teks). */
  async click(label: string): Promise<void> {
    await this.waitFor(`(${findButton})(${JSON.stringify(label)}) !== null`)
    await this.eval(`(${findButton})(${JSON.stringify(label)}).click()`)
  }

  /** Mengisi input/select gaya React (memicu onChange). */
  async fill(selector: string, value: string): Promise<void> {
    await this.waitFor(`document.querySelector(${JSON.stringify(selector)}) !== null`)
    await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
        : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    })()`)
  }

  text(): Promise<string> {
    return this.eval<string>('document.body.innerText')
  }

  close(): void {
    this.ws.close()
  }
}

/** Dijalankan di halaman: cari tombol yang terlihat berdasarkan teks/aria-label. */
const findButton = `(label) => {
  const all = [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
  return all.find((b) => b.innerText.trim() === label || b.getAttribute('aria-label') === label)
    ?? all.find((b) => b.innerText.includes(label)) ?? null;
}`

const delay = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

export class ElectronApp {
  private constructor(
    private readonly child: ChildProcess,
    private readonly port: number,
    readonly userDataDir: string,
  ) {}

  static async launch(): Promise<ElectronApp> {
    const userDataDir = await mkdtemp(join(tmpdir(), 'mimbar-e2e-'))
    const env: NodeJS.ProcessEnv = { ...process.env, MIMBAR_USER_DATA_DIR: userDataDir }
    delete env.ELECTRON_RUN_AS_NODE
    const child = spawn(electronBinary, ['--remote-debugging-port=0', ROOT], {
      cwd: ROOT,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const port = await new Promise<number>((ok, fail) => {
      let log = ''
      const timer = setTimeout(() => fail(new Error(`Electron tidak siap:\n${log}`)), 30_000)
      const onData = (chunk: Buffer) => {
        log += chunk.toString()
        const match = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(log)
        if (match) {
          clearTimeout(timer)
          ok(Number(match[1]))
        }
      }
      child.stderr?.on('data', onData)
      child.stdout?.on('data', onData)
      child.once('exit', (code) => {
        clearTimeout(timer)
        fail(new Error(`Electron keluar (kode ${code}):\n${log}`))
      })
    })
    return new ElectronApp(child, port, userDataDir)
  }

  async targets(): Promise<Target[]> {
    const response = await fetch(`http://127.0.0.1:${this.port}/json/list`)
    return ((await response.json()) as Target[]).filter((t) => t.type === 'page')
  }

  /** Menunggu jendela yang URL-nya cocok dengan predikat lalu menyambung ke sana. */
  async page(match: (url: string) => boolean, timeoutMs = 20_000): Promise<Page> {
    const started = Date.now()
    while (Date.now() - started < timeoutMs) {
      const target = (await this.targets().catch(() => [])).find((t) => match(t.url))
      if (target) return Page.connect(target)
      await delay(200)
    }
    throw new Error('Jendela yang dicari tidak muncul')
  }

  async close(): Promise<void> {
    if (this.child.exitCode === null) {
      const exited = new Promise((ok) => this.child.once('exit', ok))
      this.child.kill()
      await Promise.race([exited, delay(5_000)])
    }
    await rm(this.userDataDir, { recursive: true, force: true, maxRetries: 5 }).catch(
      () => undefined,
    )
  }
}
