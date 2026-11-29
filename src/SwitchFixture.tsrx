import { useState } from 'octane'
import { Button, SafeArea, Switch, Text, VStack } from '@octane-xplat/ui'

export function SwitchFixture(props: { openNativeControls: () => void }) @{
  const [checked, setChecked] = useState(false)
  const [disabled, setDisabled] = useState(false)

  <SafeArea>
    <VStack className="switch-fixture">
      <Switch
        testID="switch-fixture.xplat"
        label="Sample alerts"
        description="Send a synthetic alert."
        value={checked}
        isDisabled={disabled}
        onChange={(next) => {
          console.log(`switch-fixture Xplat onChange checked=${next}`)
          setChecked(next)
        }}
      />
      <Text>{`Controlled state: ${checked ? 'on' : 'off'}`}</Text>
      <Button
        testID="switch-fixture.disabled"
        label={disabled ? 'Enable switch' : 'Disable switch'}
        clickAction={() => setDisabled(!disabled)}
      />
      <Button
        testID="switch-fixture.native-controls"
        label="Open NativeScript controls"
        clickAction={props.openNativeControls}
      />
    </VStack>
  </SafeArea>
}
