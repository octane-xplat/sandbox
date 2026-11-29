import { runMacOSApp } from '@octane-xplat/macos-appkit/host'
import type { UniversalComponent } from 'octane/universal/native'
import { ButtonSmoke } from './ButtonSmoke.tsrx'

runMacOSApp({ title: 'Sandbox Button Smoke' }, ({ root, window }) => {
  // The macOS preset supplies the universal component metadata at build time.
  root.render(ButtonSmoke as unknown as UniversalComponent, { parentWindow: window })
})
