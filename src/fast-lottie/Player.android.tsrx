/** @jsxImportSource @octane-xplat/jsx */
import { Application, type ContentView } from '@nativescript/core'
import { useEffect, useRef } from 'octane'
import { AndroidPlayback } from './playback.android'
import type { PlayerProps } from './samples'

export function Player(props: PlayerProps) {
  const imageView = useRef<android.widget.ImageView | null>(null)
  const player = useRef<AndroidPlayback | null>(null)

  useEffect(() => {
    player.current?.update(props)
  }, [props.sample, props.sceneLabel, props.playing, props.loop])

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

  return <contentview
    className={props.sceneLabel ? 'list-preview-image' : 'tour-preview-image'}
    accessibilityLabel={props.sample.title + ' animation'}
    onLoaded={(event) => {
      if (imageView.current) {
        return
      }
      const host = event.object as unknown as ContentView
      const container = host.nativeViewProtected as android.view.ViewGroup
      const view = new android.widget.ImageView(container.getContext())
      container.addView(view, -1, -1)
      imageView.current = view
      try {
        player.current = new AndroidPlayback(view, props)
      } catch (error) {
        console.error('[FastLottieTour] error ' + String(error))
        props.onStatus('error')
      }
    }}
    onUnloaded={() => {
      player.current?.close()
      player.current = null
      const view = imageView.current
      if (view) {
        const parent = view.getParent() as android.view.ViewGroup | null
        parent?.removeView(view)
        imageView.current = null
      }
    }}
  />
}
