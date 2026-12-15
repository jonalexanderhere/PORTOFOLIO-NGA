const dialog = document.querySelector('#demo')
const fileForm = document.querySelector('#file')
const urlForm = document.querySelector('#url')
const fileResult = document.querySelector('#file-result')
const urlResult = document.querySelector('#url-result')
let revision = 0

for (const button of document.querySelectorAll('[data-project]')) {
  button.addEventListener('click', () => {
    const selected = button.dataset.project
    fileForm.hidden = selected !== 'file'
    urlForm.hidden = selected !== 'url'
    dialog.querySelector('h2').textContent = button.querySelector('strong').textContent
    dialog.showModal()
    dialog.querySelector('form:not([hidden]) input').focus({ preventScroll: true })
  })
}
dialog.querySelector('#exit').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const rect = dialog.getBoundingClientRect()
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    dialog.close()
})
dialog.addEventListener('close', () => {
  revision++
  fileForm.reset()
  urlForm.reset()
  fileResult.textContent = ''
  urlResult.textContent = ''
})
fileForm.addEventListener('input', () => {
  fileResult.textContent = ''
  revision++
})
fileForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  const current = ++revision
  const file = document.querySelector('#upload').files[0]
  const expected = document.querySelector('#digest').value.trim().toLowerCase()
  if (!file) {
    fileResult.textContent = 'Pilih berkas terlebih dahulu.'
    return
  }
  if (file.size > 50 * 1024 * 1024) {
    fileResult.textContent = 'Ukuran berkas melebihi 50 MB.'
    return
  }
  if (expected && !/^[a-f0-9]{64}$/.test(expected)) {
    fileResult.textContent = 'Nilai pembanding harus terdiri dari 64 karakter 0–9 atau a–f.'
    return
  }
  if (!crypto.subtle) {
    fileResult.textContent = 'Buka situs melalui HTTPS atau localhost untuk memakai fitur ini.'
    return
  }
  fileResult.textContent = 'Menghitung…'
  try {
    const buffer = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    if (current !== revision) return
    const hex = Array.from(new Uint8Array(buffer), (n) => n.toString(16).padStart(2, '0')).join('')
    let message = 'SHA-256\n' + hex
    if (expected)
      message +=
        '\n\n' + (hex === expected ? 'Cocok dengan nilai pembanding.' : 'Berbeda dari nilai pembanding.')
    fileResult.textContent = message
  } catch {
    if (current === revision) fileResult.textContent = 'Berkas tidak dapat dibaca. Silakan pilih ulang.'
  }
})
urlForm.addEventListener('input', () => {
  urlResult.textContent = ''
})
urlForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const text = document.querySelector('#address').value.trim()
  try {
    if (!/^https?:\/\/[^/\s]/i.test(text)) throw new Error()
    const url = new URL(text)
    const lines = [
      ['Protokol', url.protocol.slice(0, -1)],
      ['Host', url.hostname],
      ['Port', url.port || 'bawaan'],
      ['Jalur', url.pathname],
      ['Kueri', url.search.slice(1)],
      ['Fragmen', url.hash.slice(1)],
    ]
    urlResult.textContent = lines.map(([key, value]) => key.padEnd(10) + (value || '—')).join('\n')
  } catch {
    urlResult.textContent = 'Masukkan URL lengkap yang dimulai dengan https:// atau http://.'
  }
})
