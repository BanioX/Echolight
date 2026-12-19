const label = document.getElementById('offline')
const labels = {
  loading: ['Offline laden …', 'Preparing offline play …'],
  pending: ['Offline-Modus ausstehend', 'Offline mode pending'],
  ready: ['Offline bereit', 'Offline ready'],
  unavailable: ['Nur online', 'Online only'],
}
let current = 'loading'
function status(next = current) {
  current = next
  label.textContent = labels[current][document.documentElement.lang.startsWith('en') ? 1 : 0]
}
new MutationObserver(() => status()).observe(document.documentElement, { attributeFilter: ['lang'] })
status()

let checkId = 0
function check(worker) {
  if (!worker) return
  const id = ++checkId
  const connection = new MessageChannel()
  const timer = setTimeout(() => {
    connection.port1.close()
    if (id === checkId) status('pending')
  }, 5000)
  connection.port1.onmessage = (event) => {
    clearTimeout(timer)
    connection.port1.close()
    if (id === checkId) status(event.data === 'ready' ? 'ready' : 'unavailable')
  }
  worker.postMessage('check', [connection.port2])
}
async function prepare() {
  if (!('serviceWorker' in navigator)) return status('unavailable')
  const workers = navigator.serviceWorker
  const timer = setTimeout(() => status('pending'), 15000)
  workers.addEventListener('controllerchange', () => check(workers.controller))
  try {
    await workers.register('./sw.js', { updateViaCache: 'none' })
    const ready = await workers.ready
    check(workers.controller || ready.active)
  } catch {
    status('unavailable')
  } finally {
    clearTimeout(timer)
  }
}
prepare()
