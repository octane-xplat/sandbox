import { attachRaster, rasterSize } from './raster.android'
import { sourceFps, type PlayerProps, type Sample } from './samples'

const previewFps = 30

type FrameRequest = { sample: Sample; frame: number; generation: number }

function now() {
  return android.os.SystemClock.uptimeMillis()
}

export class AndroidPlayback {
  private readonly raster: ReturnType<typeof attachRaster>
  private props: PlayerProps
  private closed = false
  private timer?: ReturnType<typeof setTimeout>
  private pending?: FrameRequest
  private generation = 0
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
    this.raster = attachRaster(view.getContext(), (error) => this.fail(error))
    if (props.sceneLabel) {
      console.log('[FastLottieList] mount ' + props.sceneLabel)
    }
    this.tick()
  }

  update(props: PlayerProps) {
    if (this.closed) {
      return
    }
    const previous = this.props
    this.props = props
    if (previous.sample !== props.sample || previous.sceneLabel !== props.sceneLabel) {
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
    this.raster.close()
    if (this.props.sceneLabel) {
      console.log('[FastLottieList] release ' + this.props.sceneLabel)
    }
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

  private fail(error: unknown) {
    if (this.closed) {
      return
    }
    console.error('[FastLottieTour] error ' + String(error))
    this.close()
    this.props.onStatus('error')
  }

  private present(request: FrameRequest, encoded: string, background: boolean, rasterized: boolean) {
    const bytes = android.util.Base64.decode(encoded, android.util.Base64.NO_WRAP)
    if (!background || bytes.length !== rasterSize * rasterSize * 4) {
      throw new Error('Invalid raster frame')
    }
    const bitmap = android.graphics.Bitmap.createBitmap(rasterSize, rasterSize, android.graphics.Bitmap.Config.ARGB_8888)
    bitmap.copyPixelsFromBuffer(java.nio.ByteBuffer.wrap(bytes))
    this.view.setImageBitmap(bitmap)

    this.presented++
    const first = this.shown < 0
    this.shown = request.frame
    if (first) {
      console.log('[FastLottieTour] first ' + request.sample.id + ' frame=' + request.frame +
        ' size=' + rasterSize + 'x' + rasterSize + ' bytes=' + bytes.length + ' background=' + background +
        ' attached=' + this.view.isAttachedToWindow())
      if (this.props.sceneLabel) {
        console.log('[FastLottieList] first ' + this.props.sceneLabel + ' source=' + request.sample.id +
          ' rasterized=' + rasterized + ' attached=' + this.view.isAttachedToWindow())
      }
      this.props.onStatus('ready')
    }
  }

  private tick() {
    clearTimeout(this.timer)
    if (this.closed || this.pending || !this.active) {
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

    const request = { sample, frame, generation: this.generation }
    this.pending = request
    this.raster.request(this.props.sceneLabel ?? 'tour', sample, frame, (result) => {
      this.pending = undefined
      try {
        if (this.active && request.generation === this.generation) {
          this.present(request, result.encoded, result.background, result.rasterized)
        }
        this.tick()
      } catch (error) {
        this.fail(error)
      }
    })
  }

  private logRun(event: string, elapsed: number) {
    // Log the first wrap for each play interval without filling logcat while idle.
    if (event === 'wrapped' && this.cycle !== 0) {
      return
    }
    console.log('[FastLottieTour] ' + event + ' ' + (this.props.sceneLabel ?? this.props.sample.id) +
      ' framesPresented=' + this.presented + ' elapsedMs=' + elapsed + ' attached=' + this.view.isAttachedToWindow())
  }
}
