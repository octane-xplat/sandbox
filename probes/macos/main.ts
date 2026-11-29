import { runMacOSApp, type MacOSAppMount } from '@octane-xplat/macos-appkit/host'
import type { UniversalComponent } from 'octane/universal/native'
import {
  NSEvent, NSEventMask, NSEventType, NSProcessInfo,
  type CGPoint, type CGRect, type NSResponder, type NSScrollView, type NSView,
} from '@octane-xplat/platform/macos'
import { activations, cases, Fixture, rows, viewports } from './Fixture.tsrx'
import '@octane-xplat/ui/theme/tokens.css'

type Debug = { findId(id: string): NSView | null }
type PressHost = NSView & { accessibilityPerformPress?(): boolean }

function log(event: string, data: unknown) {
  console.log('[probe] ' + event + ' ' + JSON.stringify(data))
}

function settle() {
  return new Promise<void>((resolve) => setTimeout(resolve, 180))
}

function box(rect: CGRect) {
  return { x: rect.origin.x, y: rect.origin.y, width: rect.size.width, height: rect.size.height }
}

function frame(view: NSView) {
  return box(view.convertRectToView(view.bounds, null))
}

function describe(view: NSResponder | null) {
  if (!view) {return null}
  const host = view as NSView
  return { class: String(view.className), id: host.identifier || null, label: host.accessibilityLabel || null }
}

function belongsTo(target: NSView | null, ancestor: NSView): boolean {
  for (let view = target; view; view = view.superview) {
    if (view === ancestor || view.isEqual(ancestor)) {return true}
  }
  return false
}

async function run({ app, window, contentView }: MacOSAppMount) {
  const debug = Reflect.get(globalThis, '__xplatMacOSDebug') as Debug | undefined
  if (!debug) {throw Error('Start with OCTANE_MACOS_AUTOMATION=1 to inspect mounted native hosts')}

  function find(id: string): NSView {
    const host = debug!.findId(id)
    if (!host) {throw Error('No mounted host for ' + id)}
    return host
  }

  function viewport(id: string): NSScrollView {
    return (viewports.get(id)?.native ?? find(id)) as NSScrollView
  }

  function measure(phase: string) {
    log('layout', {
      phase,
      window: frame(contentView),
      cases: cases.map(({ id }) => {
        const scroll = viewport(id)
        const { contentView: clip, documentView: doc } = scroll
        const mounted = rows
          .map((row) => debug!.findId(id + '-row-' + row))
          .filter((view): view is NSView => Boolean(view?.superview))
        const last = mounted.at(-1)
        return {
          id, parent: frame(find(id + '-column')), viewport: frame(clip),
          scroll: frame(scroll),
          document: doc ? box(doc.frame) : null,
          flipped: Boolean(doc?.flipped), clip: box(clip.bounds),
          mounted: mounted.length,
          rowHeights: [...new Set(mounted.map((view) => view.frame.size.height))],
          last: last ? frame(last) : null,
        }
      }),
    })
  }

  let stage = 'setup'
  const eventMask = NSEventMask.LeftMouseDown | NSEventMask.LeftMouseUp | NSEventMask.KeyDown | NSEventMask.KeyUp
  const monitor = NSEvent.addLocalMonitorForEventsMatchingMaskHandler(eventMask, (event) => {
    const point = event.locationInWindow
    const isPointer = event.type === NSEventType.LeftMouseDown || event.type === NSEventType.LeftMouseUp
    log('event', {
      stage, type: event.type, window: event.windowNumber, keyWindow: window.keyWindow,
      ...(isPointer ? { x: point.x, y: point.y } : { keyCode: event.keyCode }),
      responder: describe(window.firstResponder),
    })
    return event
  })

  function hitAt(point: CGPoint): NSView | null {
    const parent = contentView.superview
    return contentView.hitTest(parent ? parent.convertPointFromView(point, null) : point)
  }

  function target(id: string, clip?: NSView) {
    const host = find(id)
    const button = frame(host)
    const visible = frame(clip ?? contentView)
    const windowBox = frame(contentView)
    const point = { x: button.x + button.width / 2, y: button.y + button.height / 2 }
    const inside =
      button.width > 0 && button.height > 0 &&
      button.x >= Math.max(visible.x, windowBox.x) - 0.1 &&
      button.y >= Math.max(visible.y, windowBox.y) - 0.1 &&
      button.x + button.width <= Math.min(visible.x + visible.width, windowBox.x + windowBox.width) + 0.1 &&
      button.y + button.height <= Math.min(visible.y + visible.height, windowBox.y + windowBox.height) + 0.1
    const hit = hitAt(point)
    log('target', {
      id, button, viewport: visible, inside, point, host: describe(host), hit: describe(hit),
      hitWithinButton: belongsTo(hit, host),
    })
    return { host, point, inside }
  }

  function postMouse(point: CGPoint) {
    for (const type of [NSEventType.LeftMouseDown, NSEventType.LeftMouseUp]) {
      const event = NSEvent.mouseEventWithTypeLocationModifierFlagsTimestampWindowNumberContextEventNumberClickCountPressure(
        type, point, 0, NSProcessInfo.processInfo.systemUptime, window.windowNumber, null, 1, 1,
        type === NSEventType.LeftMouseDown ? 1 : 0,
      )
      app.postEventAtStart(event, false)
    }
  }

  function postSpace(point: CGPoint) {
    for (const type of [NSEventType.KeyDown, NSEventType.KeyUp]) {
      const event = NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        type, point, 0, NSProcessInfo.processInfo.systemUptime, window.windowNumber, null, ' ', ' ', false, 49,
      )
      app.postEventAtStart(event, false)
    }
  }

  async function attempt(id: string, method: string, dispatch: () => unknown) {
    stage = id + ':' + method
    const before = activations.get(id) ?? 0
    const dispatchResult = dispatch()
    await settle()
    const delta = (activations.get(id) ?? 0) - before
    log('result', { id, method, delta, dispatchResult, responder: describe(window.firstResponder) })
    return delta
  }

  try {
    log('window', { number: window.windowNumber, key: window.keyWindow, visible: window.visible })
    measure('mount')
    const insert = target('insert-rows')
    const insertedByPointer = insert.inside
      ? await attempt('insert-rows', 'pointer', () => postMouse(insert.point))
      : 0
    if (!insertedByPointer) {
      const action = (insert.host as PressHost).accessibilityPerformPress
      if (action) {await attempt('insert-rows', 'accessibility', () => action.call(insert.host))}
    }
    measure('after-insert')

    for (const { id } of cases) {
      const scroll = viewport(id)
      const clip = scroll.contentView
      const doc = scroll.documentView
      if (!doc || !debug.findId(id + '-row-36')) {
        log('skip', { id, reason: 'No mounted document or final row' })
        continue
      }
      const extent = Math.max(0, doc.frame.size.height - clip.bounds.size.height)
      const handle = viewports.get(id)
      if (!handle) {
        throw Error('No mounted ScrollableArea handle for ' + id)
      }
      const offset = () => doc.flipped ? clip.bounds.origin.y : extent - clip.bounds.origin.y
      const initial = offset()
      handle.scrollToOffset({ block: 0 })
      await settle()
      const top = offset()
      handle.scrollToOffset({ block: 10000 })
      await settle()
      log('scroll-end', {
        id, extent, initial, top, offset: offset(),
        clip: box(clip.bounds), last: frame(find(id + '-row-36')),
      })
      let buttonId = id + '-button-36'
      let button = target(buttonId, clip)
      if (!button.inside) {
        buttonId = id + '-button-1'
        button = target(buttonId, clip)
      }
      if (!button.inside) {continue}

      await attempt(buttonId, 'pointer', () => postMouse(button.point))
      const accepted = window.makeFirstResponder(button.host)
      const focused = belongsTo(window.firstResponder as NSView | null, button.host)
      log('focus', {
        id: buttonId, accepted, focused,
        responder: describe(window.firstResponder),
      })
      if (focused) {await attempt(buttonId, 'space', () => postSpace(button.point))}
      const action = (button.host as PressHost).accessibilityPerformPress
      if (action) {await attempt(buttonId, 'accessibility', () => action.call(button.host))}
      else {log('skip', { id: buttonId, reason: 'Host does not expose accessibilityPerformPress' })}
    }
    log('complete', Object.fromEntries(activations))
  } finally {
    NSEvent.removeMonitor(monitor)
  }
}

runMacOSApp({ title: 'Xplat Scroll Button Probe', size: { width: 860, height: 360 } }, (mount) => {
  mount.root.render(Fixture as unknown as UniversalComponent<Record<string, never>>, {})
  setTimeout(() => void run(mount).catch((error) => log('error', String(error.stack ?? error))), 600)
})
