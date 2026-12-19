const label = document.getElementById('offline')
function status(text) {
  label.textContent = text
}
async function prepare() {
  if (!('serviceWorker' in navigator)) return status('Nur online')
  try {
    await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    const timer = setTimeout(() => status('Offline-Modus ausstehend'), 15000)
    const ready = await navigator.serviceWorker.ready
    clearTimeout(timer)
    const connection = new MessageChannel()
    connection.port1.onmessage = (event) => {
      status(event.data === 'ready' ? 'Offline bereit' : 'Nur online')
      connection.port1.close()
    }
    ready.active.postMessage('check', [connection.port2])
  } catch {
    status('Nur online')
  }
}
prepare()
