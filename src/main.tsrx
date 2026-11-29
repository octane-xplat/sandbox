/** @jsxImportSource @octane-xplat/jsx */

// Native entry for the mounted Switch accessibility fixture.
import { Application, Frame, Page } from '@nativescript/core'
import { renderNativeScriptApp } from '@nativescript-community/octane'
import { prepareFullScreenPage } from '@octane-xplat/ui/nativescript'
import { SwitchFixture } from './SwitchFixture.tsrx'
import { createNativeSwitchControls } from './native-switch-controls.mobile'
import '@octane-xplat/ui/theme/tokens.css'
import './style.css'

const entry = {
  create: () => {
    // A Frame hosts the root Page. RouteOutlet binds canonical routing
    // to this Frame when the app adds generated routes.
    const frame = new Frame()
    // Full-screen page: SafeArea owns safe-area padding.
    const page = prepareFullScreenPage(new Page())

    page.actionBarHidden = true
    function Fixture() @{
      <SwitchFixture openNativeControls={() => frame.navigate({ create: createNativeSwitchControls })} />
    }

    renderNativeScriptApp(page, Fixture)
    frame.navigate({ create: () => page })
    return frame
  },
}

// Under the vite dev session the placeholder bootstrap has already run
// Application.run(), and a module-graph reload re-evaluates this entry.
// Android's run() throws "Application is already started" on re-entry
// (iOS core handles the placeholder handoff internally); resetRootView is
// the documented way to swap the root of a running app.
if (Application.started) {
  Application.resetRootView(entry)
} else {
  Application.run(entry)
}
