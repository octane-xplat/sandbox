/** @jsxImportSource @octane-xplat/jsx */
import { useEffect } from 'octane'
import { Text } from '@octane-xplat/ui'
import type { PlayerProps } from './samples'

export function Player(props: PlayerProps) {
  useEffect(() => {
    props.onStatus('unavailable')
  }, [props.sample])

  return <Text className="tour-muted">Animation playback is available on Android.</Text>
}
