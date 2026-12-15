import { loadLyrics, playback, closeMonitor } from './monitor'
const tracks = [
  ['8yoaQTyzHrU', 'Negoro Angin', 'Nayla Fardila · Thailand Edit by 0landrys'],
  ['V6cQ4LyvOgg', '1000X', 'Ghea Indrawari'],
  ['tGv7CUutzqU', 'About You', 'The 1975'],
  ['XMXVE_56mkg', 'Penyihir', 'Ghea Indrawari'],
  ['aSPGUd44Tc8', 'Tarian Penghancur Raya', '.Feast'],
  ['04qNuHxVTFo', 'Laksmana Raja Di Laut', 'Iyeth Bustami · Amapiano Edit by 0landrys'],
]
const $ = (selector) => document.querySelector(selector)
const list = $('#tracks')
const status = $('.music-status')
const deck = $('.video-box')
const screen = $('#screen')
const tape = $('[data-model=tape]')
const direct = $('#youtube')
const file = location.protocol === 'file:'
const watch = (id) => 'https://www.youtube.com/watch?v=' + id
let current = 0,
  player,
  frame,
  api,
  timeout
function select(i) {
  current = i
  direct.href = watch(tracks[i][0])
  buttons.forEach((btn, n) => btn.setAttribute('aria-pressed', String(n === i)))
  status.textContent = 'Pilihan saat ini — ' + tracks[i][1]
}
function dismiss() {
  closeMonitor()
  clearTimeout(timeout)
  player?.destroy?.()
  player = null
  frame = null
  screen.replaceChildren()
  deck.hidden = true
  tape.hidden = false
  buttons.forEach((btn) => btn.setAttribute('aria-pressed', 'false'))
  status.textContent = ''
}
function unavailable() {
  closeMonitor()
  clearTimeout(timeout)
  status.textContent = 'Jika pemutar tidak tersedia, buka lagu langsung di YouTube.'
}
// Load one video at a time to preserve the selected track and the supplied order.
function attach() {
  if (!frame || !window.YT?.Player || player) return
  const active = frame
  player = new YT.Player(active, {
    events: {
      onReady(e) {
        if (active !== frame) return
        clearTimeout(timeout)
        e.target.playVideo()
      },
      onStateChange(e) {
        if (active !== frame) return
        playback(null)
        if (e.data === 0) {
          select((current + 1) % tracks.length)
          e.target.loadVideoById(tracks[current][0])
        }
        if (e.data === 1) {
          clearTimeout(timeout)
          const id = new URL(e.target.getVideoUrl()).searchParams.get('v')
          const index = tracks.findIndex((row) => row[0] === id)
          if (index !== -1) select(index)
          loadLyrics(tracks[current], e.target.getDuration())
          playback(() => e.target.getCurrentTime())
        }
      },
      onError() {
        if (active === frame) unavailable()
      },
    },
  })
}
function start(i) {
  const index = (i + tracks.length) % tracks.length
  if (file) {
    window.open(watch(tracks[index][0]), '_blank', 'noopener,noreferrer')
    return
  }
  dismiss()
  select(index)
  $('#lyrics').textContent = 'Lirik akan tampil saat lagu diputar.'
  $('#stamp').textContent = '00:00'
  tape.hidden = true
  deck.hidden = false
  const id = tracks[index][0]
  const params = new URLSearchParams({
    enablejsapi: '1',
    origin: location.origin,
    autoplay: '1',
    playsinline: '1',
    rel: '0',
    cc_load_policy: '1',
  })
  frame = document.createElement('iframe')
  frame.title = 'Playlist Naura di YouTube'
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  frame.src = 'https://www.youtube.com/embed/' + id + '?' + params
  screen.replaceChildren(frame)
  timeout = setTimeout(unavailable, 12000)
  if (window.YT?.Player) attach()
  else if (!api) {
    window.onYouTubeIframeAPIReady = attach
    api = document.createElement('script')
    api.src = 'https://www.youtube.com/iframe_api'
    api.onerror = () => {
      api.remove()
      api = null
      if (frame) unavailable()
    }
    document.head.append(api)
  }
  if (deck.getBoundingClientRect().top < 0 || deck.getBoundingClientRect().bottom > innerHeight)
    deck.scrollIntoView({ block: 'center' })
}
const buttons = tracks.map(([id, title, artist], i) => {
  const li = document.createElement('li')
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-pressed', 'false')
  button.setAttribute('aria-label', 'Putar ' + title + ' — ' + artist)
  button.innerHTML =
    '<span class="mono">0' +
    (i + 1) +
    '</span><span><strong>' +
    title +
    '</strong><small>' +
    artist +
    '</small></span><i></i>'
  button.onclick = () => start(i)
  li.append(button)
  list.append(li)
  return button
})
tape.onclick = () => start(0)
$('#previous').onclick = () => start(current - 1)
$('#next-track').onclick = () => start(current + 1)
$('#stop-music').onclick = () => {
  dismiss()
  tape.focus({ preventScroll: true })
}
if (file)
  status.textContent = 'Dalam versi offline, pilih lagu untuk membukanya di YouTube. Perlu internet.'
