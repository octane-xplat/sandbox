# macOS ScrollableArea and Button probe

Run this from the sandbox root on macOS with Node 22.22.2 or later, pnpm 11.24.0, and the AppKit toolchain.

```sh
pnpm install --frozen-lockfile
OCTANE_MACOS_AUTOMATION=1 XPLAT_MACOS_DEV_SIGNING_IDENTITY=- pnpm xplat dev macos
```

A native window mounts four stock `ScrollableArea` instances. Two viewports use `height={240}`. The other two use flex growth in separate 280 pt columns with a 40 pt header. Each layout mounts 36 fixed 40 pt rows in one case and inserts the same rows using the stock **Insert rows** button in the other.

The host logs native frames and attached rows, inserts the rows by queuing AppKit mouse down and up, and uses the public scroll handle to seek to the top and end. For each viewport it checks that a row button is inside both the clip and the window. It records the native hit target, action counts from queued mouse events, action counts from queued Space events with the button as first responder, and action counts from a direct `accessibilityPerformPress` call. Look for the `[probe] complete` record, then stop the dev command.

The input test covers synthetic events in the app queue and direct focus assignment. The local AppKit event monitor confirms delivery.
