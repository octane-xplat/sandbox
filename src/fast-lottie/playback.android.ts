import { protocolVersion, sourceFps, type PlayerProps, type Sample } from './samples'

const size = 144
const previewFps = 30
const requestTimeout = 10000

type FrameRequest = { id: number; sample: Sample; frame: number; generation: number }
type Reply = [kind: number, ...values: unknown[]]

function readAsset(view: android.view.View, name: string) {
  const stream = view.getContext().getAssets().open('fast-lottie/' + name)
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

function now() {
  return android.os.SystemClock.uptimeMillis()
}

export class AndroidPlayback {
  private readonly worker = new Worker(new URL('./raster-worker.android.ts', import.meta.url))
  private props: PlayerProps
  private ready = false
  private simd = false
  private closed = false
  private timer?: ReturnType<typeof setTimeout>
  private deadline?: ReturnType<typeof setTimeout>
  private pending?: FrameRequest
  private nextId = 0
  private generation = 0
  private scene?: Sample
  private shown = -1
  private startFrame = 0
  private startedAt?: number
  private presented = 0
  private cycle = 0
  private finished = false
  private active = true

  constructor(private readonly view: android.widget.ImageView, props: PlayerProps) {
    this.props = props
    view.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER)
    this.worker.onmessage = ({ data }) => {
      if (this.closed) {
        return
      }
      try {
        this.receive(data as Reply)
      } catch (error) {
        this.fail(error)
      }
    }
    this.worker.onerror = (event) => this.fail(event.message)
    this.worker.onmessageerror = () => this.fail('Could not decode a worker response')
    try {
      this.armDeadline()
      this.worker.postMessage(['wasm', readAsset(view, 'fastlottie_simd_v2.wasm')])
      this.worker.postMessage([-1, protocolVersion, 'fastlottie:wasm'])
    } catch (error) {
      this.fail(error)
    }
  }

  update(props: PlayerProps) {
    if (this.closed) {
      return
    }
    const previous = this.props
    this.props = props
    if (previous.sample !== props.sample) {
      this.shown = -1
      this.resetClock(0)
      this.view.setImageDrawable(null)
      this.props.onStatus('loading')
      console.log('[FastLottieTour] selected ' + props.sample.id)
    } else if (previous.playing !== props.playing && (!this.finished || props.playing)) {
      const frame = this.finished ? 0 : Math.max(0, this.shown)
      this.resetClock(frame)
      this.props.onStatus(this.shown >= 0 ? 'ready' : 'loading')
      console.log('[FastLottieTour] ' + (props.playing ? 'play' : 'pause') + ' ' + props.sample.id + ' fromFrame=' + frame)
    } else if (previous.loop !== props.loop) {
      if (!this.finished) {
        this.resetClock(Math.max(0, this.shown))
      }
      console.log('[FastLottieTour] loop=' + props.loop + ' ' + props.sample.id)
    }
    this.tick()
  }

  setActive(active: boolean) {
    if (this.closed || this.active === active) {
      return
    }
    this.active = active
    if (!this.finished) {
      this.resetClock(Math.max(0, this.shown))
    }
    this.tick()
  }

  close() {
    if (this.closed) {
      return
    }
    this.closed = true
    clearTimeout(this.timer)
    clearTimeout(this.deadline)
    this.worker.terminate()
    this.view.setImageDrawable(null)
  }

  private resetClock(frame: number) {
    this.generation++
    this.startFrame = frame
    this.startedAt = undefined
    this.presented = 0
    this.cycle = 0
    this.finished = false
  }

  private armDeadline() {
    this.deadline = setTimeout(() => this.fail('Worker request timed out'), requestTimeout)
  }

  private fail(error: unknown) {
    if (this.closed) {
      return
    }
    console.error('[FastLottieTour] error ' + String(error))
    this.close()
    this.props.onStatus('error')
  }

  private receive(reply: Reply) {
    if (reply[0] === -2 && reply[1] === protocolVersion) {
      clearTimeout(this.deadline)
      this.ready = true
      this.simd = reply[2] === true
      console.log('[FastLottieTour] worker protocol=' + protocolVersion + ' SIMD=' + this.simd)
      this.tick()
      return
    }

    if (reply[0] !== 0) {
      throw new Error('Worker reply ' + JSON.stringify(reply))
    }
    const request = this.pending
    if (!request || request.id !== reply[1]) {
      throw new Error('Mismatched worker frame')
    }
    this.pending = undefined
    clearTimeout(this.deadline)

    if (this.active && request.generation === this.generation) {
      this.present(request, String(reply[2]), reply[3] === true)
    }
    this.tick()
  }

  private present(request: FrameRequest, encoded: string, background: boolean) {
    const bytes = android.util.Base64.decode(encoded, android.util.Base64.NO_WRAP)
    if (!background || bytes.length !== size * size * 4) {
      throw new Error('Invalid raster frame')
    }
    const bitmap = android.graphics.Bitmap.createBitmap(size, size, android.graphics.Bitmap.Config.ARGB_8888)
    bitmap.copyPixelsFromBuffer(java.nio.ByteBuffer.wrap(bytes))
    this.view.setImageBitmap(bitmap)

    this.presented++
    const first = this.shown < 0
    this.shown = request.frame
    if (first) {
      console.log('[FastLottieTour] first ' + request.sample.id + ' frame=' + request.frame +
        ' size=' + size + 'x' + size + ' bytes=' + bytes.length + ' background=' + background +
        ' attached=' + this.view.isAttachedToWindow())
      this.props.onStatus('ready')
    }
  }

  private tick() {
    clearTimeout(this.timer)
    if (!this.ready || this.closed || this.pending || !this.active) {
      return
    }
    try {
      this.requestFrame()
    } catch (error) {
      this.fail(error)
    }
  }

  private requestFrame() {
    const { sample, playing, loop } = this.props
    if (this.scene !== sample) {
      this.worker.postMessage([1, sample.id, readAsset(this.view, sample.file), this.simd])
      this.scene = sample
    }

    let frame = 0
    if (this.shown >= 0) {
      if (!playing || this.finished) {
        return
      }
      this.startedAt ??= now()
      const elapsed = now() - this.startedAt
      const step = sourceFps / previewFps
      const offset = this.startFrame + Math.floor(elapsed * previewFps / 1000) * step
      const durationElapsed = this.startFrame + elapsed * sourceFps / 1000 >= sample.frames
      frame = loop ? offset % sample.frames : Math.min(offset, sample.frames - 1)

      if (!loop && durationElapsed) {
        frame = sample.frames - 1
        if (this.shown === frame) {
          this.finished = true
          this.logRun('finished', elapsed)
          this.props.onStatus('finished')
          return
        }
      }
      const cycle = Math.floor(offset / sample.frames)
      if (loop && cycle > this.cycle) {
        this.logRun('wrapped', elapsed)
        this.cycle = cycle
      }
      if (frame === this.shown) {
        const interval = 1000 / previewFps
        this.timer = setTimeout(() => this.tick(), Math.ceil(interval - elapsed % interval))
        return
      }
    }

    const id = ++this.nextId
    this.pending = { id, sample, frame, generation: this.generation }
    this.armDeadline()
    this.worker.postMessage([2, id, sample.id, sample.id, frame, frame, size, size, sample.frames, false])
  }

  private logRun(event: string, elapsed: number) {
    // Log the first wrap for each play interval without filling logcat while idle.
    if (event === 'wrapped' && this.cycle !== 0) {
      return
    }
    console.log('[FastLottieTour] ' + event + ' ' + this.props.sample.id +
      ' framesPresented=' + this.presented + ' elapsedMs=' + elapsed + ' attached=' + this.view.isAttachedToWindow())
  }
}
