import '../../third-party/fast-lottie/fastlottie_worker_v5.js'

type UpstreamReply = [0, number, unknown, Uint8Array, boolean] | [number, ...unknown[]]
type WorkerScope = {
  onmessage: (event: { data: unknown[] }) => void
  postMessage: (message: unknown) => void
  fetch: (url: string) => Promise<{ ok: boolean; arrayBuffer: () => Promise<ArrayBuffer> }>
}

const scope = self as unknown as WorkerScope
const raster = scope.onmessage
const send = scope.postMessage.bind(scope)
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
let wasm = ''

// Android's bitmap byte buffer takes premultiplied RGBA. The renderer returns
// premultiplied BGRA, so keep alpha and swap red and blue before transport.
function encodeBitmap(bgra: Uint8Array) {
  const rgba = new Uint8Array(bgra.length)
  for (let i = 0; i < bgra.length; i += 4) {
    rgba[i] = bgra[i + 2]
    rgba[i + 1] = bgra[i + 1]
    rgba[i + 2] = bgra[i]
    rgba[i + 3] = bgra[i + 3]
  }

  // NativeScript worker messages carry JSON. Encode a string with a portable
  // fallback for Android V8 versions without Uint8Array.toBase64.
  const bytes = rgba as Uint8Array & { toBase64?: () => string }
  if (typeof bytes.toBase64 === 'function') {
    return bytes.toBase64()
  }

  let encoded = ''
  for (let i = 0; i < rgba.length; i += 3) {
    const a = rgba[i]
    const b = rgba[i + 1] ?? 0
    const c = rgba[i + 2] ?? 0
    encoded += alphabet[a >> 2] + alphabet[((a & 3) << 4) | (b >> 4)] +
      (i + 1 < rgba.length ? alphabet[((b & 15) << 2) | (c >> 6)] : '=') +
      (i + 2 < rgba.length ? alphabet[c & 63] : '=')
  }
  return encoded
}

scope.fetch = async (url) => ({
  ok: url === 'fastlottie:wasm',
  async arrayBuffer() {
    return Uint8Array.from(android.util.Base64.decode(wasm, 0)).buffer
  },
})

scope.postMessage = (message) => {
  const reply = message as UpstreamReply
  if (reply[0] !== 0) {
    send(reply)
    return
  }

  const onMainThread = java.lang.Thread.currentThread().getId() ===
    android.os.Looper.getMainLooper().getThread().getId()
  send([0, reply[1], encodeBitmap(reply[3] as Uint8Array), !onMainThread, reply[4] === true])
}

scope.onmessage = ({ data }) => {
  if (data[0] === 'wasm') {
    wasm = String(data[1])
    return
  }

  if (data[0] === 1) {
    data[2] = Uint8Array.from(android.util.Base64.decode(String(data[2]), 0))
  }
  raster.call(scope, { data })
}
