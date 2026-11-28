/** @jsxImportSource @octane-xplat/jsx */
import { Application, type Placeholder } from '@nativescript/core'
import { useEffect, useRef } from 'octane'
import { AndroidPlayback } from './playback.android'
import type { PlayerProps } from './samples'

export function Player(props: PlayerProps) {
  const player = useRef<AndroidPlayback | null>(null)

  useEffect(() => {
    player.current?.update(props)
  }, [props.sample, props.playing, props.loop])

  useEffect(() => {
    const suspend = () => player.current?.setActive(false)
    const resume = () => player.current?.setActive(true)
    Application.on(Application.suspendEvent, suspend)
    Application.on(Application.resumeEvent, resume)
    return () => {
      Application.off(Application.suspendEvent, suspend)
      Application.off(Application.resumeEvent, resume)
      player.current?.close()
      player.current = null
    }
  }, [])

  return <placeholder
    className="tour-preview-image"
    accessibilityLabel={props.sample.title + ' animation'}
    onCreatingView={(event) => {
      const { context } = event as unknown as { context: android.content.Context }
      event.view = new android.widget.ImageView(context)
    }}
    onLoaded={(event) => {
      if (player.current) {
        return
      }
      const host = event.object as unknown as Placeholder
      player.current = new AndroidPlayback(host.nativeViewProtected, props)
    }}
    onUnloaded={() => {
      player.current?.close()
      player.current = null
    }}
  />
}
