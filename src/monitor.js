const $ = (s) => document.querySelector(s)
const canvas = $('#spectrum'),
  pen = canvas.getContext('2d')
const lyrics = $('#lyrics'),
  note = $('#audio-note'),
  listen = $('#listen')
const custom = new Map()
let key,
  lines = [],
  active = -2,
  request,
  clock,
  timer,
  elapsed = 0
let stream,
  context,
  analyser,
  bins,
  capturing = false,
  visible = true
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
function parse(text) {
  const entries = []
  const offset = Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0) / 1000
  for (const line of text.split(/\r?\n/)) {
    for (const m of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) {
      entries.push({
        at: Number(m[1]) * 60 + Number(m[2]) - offset,
        text: line.replace(/\[[^\]]+\]/g, '').trim(),
      })
    }
  }
  return entries.sort((a, b) => a.at - b.at)
}
function sync() {
  const i = lines.findLastIndex((line) => line.at <= elapsed)
  if (!lines.length || i === active) return
  active = i
  lyrics.replaceChildren(
    ...[i - 1, i, i + 1].map((n) => {
      const el = document.createElement(n === i ? 'strong' : 'small')
      el.textContent = lines[n]?.text || (n === i ? '♪' : '')
      return el
    }),
  )
}
function display(timed, plain) {
  lines = timed
  active = -2
  lyrics.classList.toggle('plain', !lines.length)
  lyrics.textContent =
    plain || 'Lirik belum tersedia untuk versi ini. Impor berkas LRC untuk menampilkan lirik sinkron.'
  lyrics.scrollTop = 0
  sync()
}
$('#lrc').onchange = async (e) => {
  const file = e.target.files[0],
    id = key
  e.target.value = ''
  if (!file || !id) return
  if (file.size > 512000) {
    note.textContent = 'Ukuran maksimum LRC 500 KB.'
    return
  }
  const parsed = parse(await file.text())
  if (key !== id) return
  if (!parsed.length) {
    note.textContent = 'Penanda waktu LRC tidak ditemukan.'
    return
  }
  request?.abort()
  custom.set(id, parsed)
  note.textContent = 'Lirik lokal aktif untuk lagu ini.'
  display(parsed)
}
export async function loadLyrics([id, title, artist], duration) {
  if (key === id) return
  request?.abort()
  const controller = (request = new AbortController())
  key = id
  if (!stream) note.textContent = ''
  elapsed = 0
  pen.clearRect(0, 0, 512, 80)
  $('#stamp').textContent = '00:00'
  if (custom.has(id)) return display(custom.get(id))
  display([], 'Mencari lirik…')
  const timeout = setTimeout(() => controller.abort(), 8500)
  try {
    const params = new URLSearchParams({
      artist_name: id === '8yoaQTyzHrU' ? 'Denny Caknan' : artist.split(' · ')[0],
      track_name: title,
    })
    const response = await fetch('https://lrclib.net/api/search?' + params, {
      signal: controller.signal,
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw Error()
    const results = await response.json()
    if (controller !== request || controller.signal.aborted) return
    const same = results.filter((r) => r.trackName?.toLowerCase() === title.toLowerCase())
    const timed = same
      .filter((r) => r.syncedLyrics && duration && Math.abs(r.duration - duration) < 5)
      .sort((a, b) => Math.abs(a.duration - duration) - Math.abs(b.duration - duration))[0]
    const plain = same.find((r) => r.plainLyrics && r.duration > 30)?.plainLyrics
    if (id === '8yoaQTyzHrU' && plain)
      display([], 'Referensi versi Denny Caknan · lirik dapat berbeda\n\n' + plain)
    else display(parse(timed?.syncedLyrics || ''), plain)
  } catch {
    if (controller === request && !custom.has(id)) display([])
  } finally {
    clearTimeout(timeout)
  }
}
function stopAudio() {
  stream?.getTracks().forEach((t) => t.stop())
  context?.close()
  stream = context = analyser = null
  listen.textContent = 'Spektrogram audio'
  $('#mode').textContent = 'Visual pemutaran'
  pen.clearRect(0, 0, 512, 80)
  note.textContent = ''
}
if (navigator.mediaDevices?.getDisplayMedia && window.AudioContext) {
  listen.hidden = false
  listen.onclick = async () => {
    if (stream) return stopAudio()
    if (!key) {
      note.textContent = 'Putar lagu di YouTube terlebih dahulu.'
      return
    }
    if (capturing) return
    const session = request
    capturing = true
    note.textContent =
      'Pilih tab portofolio ini dan aktifkan audio tab. Audio diproses lokal tanpa rekaman.'
    try {
      const capture = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: { suppressLocalAudioPlayback: false },
        preferCurrentTab: true,
        selfBrowserSurface: 'include',
        systemAudio: 'exclude',
        surfaceSwitching: 'exclude',
      })
      const video = capture.getVideoTracks()[0]
      const tab = video?.getSettings().displaySurface === 'browser'
      const audio = capture.getAudioTracks()[0]
      video?.stop()
      if (!audio || !tab || session !== request) {
        capture.getTracks().forEach((t) => t.stop())
        if (session === request) note.textContent = 'Pilih tab ini dengan opsi audio aktif.'
        return
      }
      stream = capture
      audio.onended = stopAudio
      context = new AudioContext()
      analyser = context.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.52
      bins = new Uint8Array(analyser.frequencyBinCount)
      context.createMediaStreamSource(new MediaStream([audio])).connect(analyser)
      listen.textContent = 'Hentikan analisis'
      $('#mode').textContent = 'Spektrogram · FFT'
      note.textContent = 'Audio tab dianalisis di perangkat ini.'
      await context.resume()
    } catch {
      stopAudio()
      note.textContent = 'Analisis audio tidak aktif.'
    } finally {
      capturing = false
    }
  }
}
function tick() {
  elapsed = clock?.() || 0
  const pad = (n) => String(Math.floor(n)).padStart(2, '0')
  $('#stamp').textContent = pad(elapsed / 60) + ':' + pad(elapsed % 60)
  sync()
  if (!visible || document.hidden) return
  if (analyser) {
    analyser.getByteFrequencyData(bins)
    pen.drawImage(canvas, -4, 0)
    for (let y = 0; y < 80; y++) {
      const v = bins[Math.floor(Math.pow(950, y / 80))] / 255
      pen.fillStyle = 'hsl(' + (219 + v * 178) + ' 94% ' + (6 + v * 69) + '%)'
      pen.fillRect(508, 79 - y, 4, 1)
    }
  } else {
    // YouTube exposes playback time, not samples. This is a time-based illustration.
    pen.clearRect(0, 0, 512, 80)
    for (let i = 0; i < 85; i++) {
      const a = elapsed * 4 + i * 0.19
      const h =
        3 + Math.abs(46 * Math.sin(a) * Math.cos(i * 0.26 - elapsed * 2)) + 23 * Math.sin(i * 12 + a) ** 2
      pen.fillStyle = i % 5 === 0 ? '#ffeecc' : '#ff7547'
      pen.fillRect(i * 6, 40 - h / 2, 3, h)
    }
  }
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
}).observe(canvas)
export function playback(getTime) {
  clearInterval(timer)
  clock = getTime
  if (clock) {
    tick()
    timer = setInterval(tick, reduce.matches ? 250 : 60)
  }
}
export function closeMonitor() {
  playback(null)
  request?.abort()
  key = request = null
  stopAudio()
}
window.addEventListener('pagehide', closeMonitor)
