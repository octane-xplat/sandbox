# macOS options transaction fixture

The fixture mounts a single controlled Xplat Dialog. Xplat Button activates
List options, opens a synthetic cost disclosure, switches to Prioritize inside
the same dialog, and closes it. The replay invokes the mounted AppKit
accessibility press action inside the fixture process. The app orders its
window behind existing windows and leaves desktop focus alone. The logs include
renderer tree labels, native scroll geometry, and dialog identity checks.

## Reproduce

Run from the sandbox worktree on macOS with pnpm 11.24.0 and Xcode selected.

```sh
stage=$(bash experiments/macos-options/prepare.sh)
goddard-agent resource run --json '{"resources":{"native_builds":1},"purpose":"Mount AppKit options fixture"}' -- bash "$stage/run.sh" minimal-sync minimal-none minimal-deferred radio resize resize-radio
```

To use the graph from the Atomlist comparison, pass an already prepared Xplat
checkout at `03e32306c6a33af14e839bcd19281d39c8a77b76` to `prepare.sh`.
The checkout needs its Bun install, generated declarations, built CLI, and
prebuilt macOS host assets. The preparation script links packages from that
checkout into a generated directory in this sandbox.

| Trial | Change relative to the async trial |
| --- | --- |
| `baseline` | Reveal the cost synchronously. |
| `async` | Resolve the synthetic cost after 500 ms, then switch sections. |
| `overlap` | Switch sections while the cost is loading. |
| `focus` | Focus the second section's text input in a layout effect. |
| `focus-state` | Update the rendered state synchronously from the focus callback. |
| `measure` | Observe the panel content with a stable `useMeasure` ref. |
| `switch` | Add a labeled Switch to the first section. |
| `radio` | Add a two-option RadioList to the second section. |
| `overflow` | Add synthetic rows when the cost arrives. |
| `no-scroll` | Remove the nested ScrollableArea from the overflow trial. |
| `auto-height` | Let AppKit size the nested ScrollableArea without a fixed height. |
| `resize` | Set viewport height to 180 pt at open, 260 pt after cost, and 150 pt after switching. |
| `resize-switch` | Add a labeled Switch to the resize trial. |
| `resize-radio` | Add a RadioList to the resize trial. |
| `resize-measure` | Add the measurement ref to the resize trial. |

`minimal-sync` mounts a TextInput with a Button, calls its focus handle in a
layout effect, and synchronously updates a label from `onFocus`. The two other
`minimal-*` trials omit the state write or defer it to the next timer tick.
`resize-radio` exercises the same exception through RadioList focus
synchronization during the options panel transition.

Each trial gets a fresh host process. The runner exits nonzero when the target
exception appears or a mounted-state assertion fails. A replay can print
`PASS` if all controls remained usable after the exception. See the build and
run logs under the generated stage's `evidence` directory.
