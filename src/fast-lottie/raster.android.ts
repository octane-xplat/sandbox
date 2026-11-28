import { protocolVersion, type Sample } from './samples'

export const rasterSize = 144

type Frame = { encoded: string; background: boolean; rasterized: boolean }
type Job = {
  owner: symbol
  scene: string
  sample: Sample
  frame: number
  receive: (frame: Frame) => void
}

function readAsset(context: android.content.Context, name: string) {
  const stream = context.getAssets().open('fast-lottie/' + name)
  try {
    const output = new java.io.ByteArrayOutputStream()
    const chunk = Array.create('byte', 8192)
    for (let read = stream.read(chunk); read !== -1; read = stream.read(chunk)) {
      output.write(chunk, 0, read)
    }
    return android.util.Base64.encodeToString(output.toByteArray(), android.util.Base64.NO_WRAP)
  } finally {
    stream.close()
  }
}

let current: RasterWorker | undefined
let nextScene = 0

// One worker for the mounted players. Keeping one job per owner and serving
// them in insertion order bounds queued work during scrolling.
class RasterWorker {
  private readonly worker = new Worker(new URL('./raster-worker.android.ts', import.meta.url))
  private readonly clients = new Map<symbol, (error: unknown) => void>()
  private readonly queue = new Map<symbol, Job>()
  private readonly registered = new Map<symbol, string>()
  private pending?: { id: number; job: Job; retried: boolean }
  private deadline?: ReturnType<typeof setTimeout>
  private sequence = 0
  private ready = false
  private simd = false
  private closed = false

  constructor(private readonly context: android.content.Context) {
    this.worker.onmessage = ({ data }) => {
      if (!this.closed) {
        this.run(() => this.receive(data as unknown[]))
      }
    }
    this.worker.onerror = (event) => this.fail(event.message)
    this.worker.onmessageerror = () => this.fail('Could not decode a worker response')
    try {
      this.armDeadline()
      this.worker.postMessage(['wasm', readAsset(context, 'fastlottie_simd_v2.wasm')])
      this.worker.postMessage([-1, protocolVersion, 'fastlottie:wasm'])
    } catch (error) {
      this.close()
      throw error
    }
  }

  attach(onError: (error: unknown) => void) {
    const owner = Symbol()
    const instance = ++nextScene
    this.clients.set(owner, onError)
    return {
      request: (label: string, sample: Sample, frame: number, receive: Job['receive']) => {
        if (this.closed) {
          return
        }
        this.queue.set(owner, { owner, scene: instance + '/' + label + '/' + sample.id, sample, frame, receive })
        this.run(() => this.dispatch())
      },
      close: () => {
        this.clients.delete(owner)
        this.queue.delete(owner)
        this.registered.delete(owner)
        if (this.clients.size === 0) {
          this.close()
        }
      },
    }
  }

  private armDeadline() {
    this.deadline = setTimeout(() => this.fail('Worker request timed out'), 10000)
  }

  private run(action: () => void) {
    try {
      action()
    } catch (error) {
      this.fail(error)
    }
  }

  private close() {
    if (this.closed) {
      return
    }
    this.closed = true
    clearTimeout(this.deadline)
    this.worker.terminate()
    this.queue.clear()
    this.pending = undefined
    if (current === this) {
      current = undefined
    }
  }

  private fail(error: unknown) {
    this.close()
    for (const onError of this.clients.values()) {
      onError(error)
    }
  }

  private dispatch() {
    if (!this.ready || this.closed || this.pending) {
      return
    }
    const job = this.queue.values().next().value
    if (job) {
      this.queue.delete(job.owner)
      this.send(job, false)
    }
  }

  private send(job: Job, retried: boolean) {
    const { owner, scene, sample, frame } = job
    const id = ++this.sequence
    this.pending = { id, job, retried }
    this.armDeadline()
    if (retried || this.registered.get(owner) !== scene) {
      this.worker.postMessage([1, scene, readAsset(this.context, sample.file), this.simd])
      this.registered.set(owner, scene)
    }
    this.worker.postMessage([2, id, scene, scene, frame, frame, rasterSize, rasterSize, sample.frames, false])
  }

  private receive(reply: unknown[]) {
    clearTimeout(this.deadline)
    if (reply[0] === -2 && reply[1] === protocolVersion) {
      this.ready = true
      this.simd = reply[2] === true
      // Distinct keys preserve per-scene caching while disabling cross-scene
      // upload fingerprinting. The list reflects separate animation assets.
      this.worker.postMessage([0, null, 32 * 1024 * 1024, false])
      console.log('[FastLottieTour] worker protocol=' + protocolVersion + ' SIMD=' + this.simd)
      this.dispatch()
      return
    }

    const pending = this.pending
    if (!pending || pending.id !== reply[1]) {
      throw new Error('Unexpected worker reply ' + JSON.stringify(reply))
    }
    this.pending = undefined
    const { job } = pending
    if (this.clients.has(job.owner)) {
      if (reply[0] === 3 && !pending.retried) {
        this.send(job, true)
        return
      }
      if (reply[0] === 0 && typeof reply[2] === 'string') {
        job.receive({ encoded: reply[2], background: reply[3] === true, rasterized: reply[4] === true })
      } else {
        this.clients.get(job.owner)?.(new Error('Worker frame failed ' + JSON.stringify(reply)))
      }
    }
    this.dispatch()
  }
}

export function attachRaster(context: android.content.Context, onError: (error: unknown) => void) {
  current ??= new RasterWorker(context)
  return current.attach(onError)
}
