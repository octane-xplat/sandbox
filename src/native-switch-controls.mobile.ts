import {
  AccessibilityRole,
  AccessibilityState,
  GridLayout,
  Label,
  Page,
  StackLayout,
  Switch,
} from '@nativescript/core'

export function createNativeSwitchControls() {
  const page = new Page()
  page.actionBar.title = 'NativeScript controls'

  const stack = new StackLayout()
  stack.padding = 24

  const stock = new Switch()
  stock.accessibilityLabel = 'NativeScript stock switch'
  stock.accessibilityHint = 'Send a synthetic alert.'
  stock.checked = false
  stock.on('checkedChange', () => {
    console.log(`switch-fixture NativeScript stock checked=${stock.checked}`)
  })
  stack.addChild(stock)

  // A generic View with an assigned switch role exercises NativeScript's
  // accessibility delegate independently of the Xplat renderer.
  const roleSwitch = new GridLayout()
  roleSwitch.height = 56
  roleSwitch.accessible = true
  roleSwitch.accessibilityLabel = 'NativeScript assigned role'
  roleSwitch.accessibilityHint = 'Send a synthetic alert.'
  roleSwitch.accessibilityRole = AccessibilityRole.Switch
  roleSwitch.accessibilityState = AccessibilityState.Unchecked
  const text = new Label()
  text.text = 'Tap the assigned-role switch'
  text.accessible = false
  roleSwitch.addChild(text)
  roleSwitch.on('tap', () => {
    const checked = roleSwitch.accessibilityState !== AccessibilityState.Checked
    roleSwitch.accessibilityState = checked ? AccessibilityState.Checked : AccessibilityState.Unchecked
    console.log(`switch-fixture NativeScript assigned role checked=${checked}`)
  })
  stack.addChild(roleSwitch)

  page.content = stack
  return page
}
