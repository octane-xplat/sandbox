import { useState } from 'octane'
import { HStack, Pressable, SafeArea, ScrollableArea, Text, View } from '@octane-xplat/ui'
import { AnimationList } from './fast-lottie/AnimationList.tsrx'
import { Player } from './fast-lottie/Player.tsrx'
import { rendererRevision, samples, type PlayerStatus, type Sample } from './fast-lottie/samples'

const statusLabels: Record<PlayerStatus, string> = {
  loading: 'Loading animation…',
  ready: '',
  finished: 'Finished',
  unavailable: 'Android preview',
  error: 'Could not load the animation',
}

function Tour() {
  const [sample, setSample] = useState<Sample>(samples[0])
  const [playing, setPlaying] = useState(true)
  const [loop, setLoop] = useState(true)
  const [status, setStatus] = useState<PlayerStatus>('loading')
  const canPlay = status !== 'unavailable' && status !== 'error'
  const playLabel = playing ? 'Pause' : 'Play'

  function updateStatus(next: PlayerStatus) {
    setStatus(next)
    if (next === 'finished') {
      setPlaying(false)
    }
  }

  function sampleButton(option: Sample) {
    return (
      <Pressable
        key={option.id}
        className={['tour-sample', option === sample && 'tour-selected']}
        testID={`tour.sample.${option.id}`}
        accessibilityLabel={option.title}
        onPress={() => setSample(option)}
      >
        <Text className="tour-button-text">{option.title}</Text>
      </Pressable>
    )
  }

  return (
    <ScrollableArea className="tour-scroll">
      <View className="tour">
        <View className="tour-preview">
          <Player sample={sample} playing={playing} loop={loop} onStatus={updateStatus} />
        </View>

        <View className="tour-caption">
          <Text className="tour-title" testID="tour.current-sample">{sample.title}</Text>
          <Text className="tour-muted">{`${sample.source} · ${sample.format}`}</Text>
        </View>

        <HStack className="tour-row">
          <Pressable
            className="tour-primary"
            testID="tour.playback"
            accessibilityLabel={playLabel}
            disabled={!canPlay}
            onPress={() => setPlaying(!playing)}
          >
            <Text className="tour-primary-text">{playLabel}</Text>
          </Pressable>
          <Pressable
            className={['tour-sample', loop && 'tour-selected']}
            testID="tour.loop"
            accessibilityLabel={loop ? 'Loop on' : 'Loop off'}
            disabled={!canPlay}
            onPress={() => setLoop(!loop)}
          >
            <Text className="tour-button-text">{loop ? 'Loop on' : 'Loop off'}</Text>
          </Pressable>
        </HStack>
        <Text className="tour-status" testID="tour.status">
          {statusLabels[status] || (playing ? 'Playing' : 'Paused')}
        </Text>

        <Text className="tour-section">Samples</Text>
        <HStack className="tour-row">{sampleButton(samples[0])}{sampleButton(samples[1])}</HStack>
        <HStack className="tour-row">{sampleButton(samples[2])}{sampleButton(samples[3])}</HStack>

        <Text className="tour-muted">{`FastLottie renderer · ${rendererRevision.slice(0, 7)} · Apache 2.0`}</Text>
      </View>
    </ScrollableArea>
  )
}

export function App() {
  const [screen, setScreen] = useState<'list' | 'tour'>('list')
  return (
    <SafeArea className="tour-safe-area">
      <View className="tour-shell">
        <View className="tour-header">
          <Text className="tour-heading">FastLottie Tour</Text>
          <HStack className="tour-row">
            <Pressable className={['tour-sample', screen === 'list' && 'tour-selected']}
              testID="gallery.open" accessibilityLabel="Animation list" onPress={() => setScreen('list')}>
              <Text className="tour-button-text">Animation list</Text>
            </Pressable>
            <Pressable className={['tour-sample', screen === 'tour' && 'tour-selected']}
              testID="tour.open" accessibilityLabel="Sample player" onPress={() => setScreen('tour')}>
              <Text className="tour-button-text">Sample player</Text>
            </Pressable>
          </HStack>
        </View>
        {screen === 'list' ? <AnimationList /> : <Tour />}
      </View>
    </SafeArea>
  )
}
