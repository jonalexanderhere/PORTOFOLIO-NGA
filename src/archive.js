import { sequence, cascade } from './sequence'
const categories = ['Semua', 'Penghargaan', 'Sertifikasi', 'Partisipasi']
const records = [
  [23, 1, 'NASA', 'Letter of Appreciation · 2026'],
  [5, 1, 'LappungCTF Vol. 2', 'Juara 5 · 2025'],
  [24, 1, 'LKS Provinsi Lampung', 'Juara 3 · Cyber Security · 2025'],
  [22, 1, 'Gubernur Lampung', 'Piagam penghargaan · 2026'],
  [0, 2, 'CTIGA', 'Certified Threat Intelligence & Governance Analyst'],
  [1, 2, 'CRTOM', 'Certified Red Team Operations Management'],
  [2, 2, 'CCEP', 'Certified Cybersecurity Educator Professional'],
  [3, 2, 'CCPP', 'Certified C++ Practitioner Professional'],
  [11, 1, 'Kementerian Pekerjaan Umum', 'PU CSIRT · 2026'],
  [12, 1, 'University of Oslo', 'UiO-CERT · 2026'],
  [10, 1, 'University of San Diego', 'Information Technology Services · 2025'],
  [19, 1, 'BRI Life', 'Apresiasi pelaporan keamanan · 2026'],
  [17, 1, 'BMKG', 'Apresiasi keamanan siber · 2025'],
  [16, 1, 'Universitas Airlangga', 'Certificate of Achievement · 2026'],
  [15, 1, 'Pemerintah Provinsi DKI Jakarta', 'Diskominfotik · 2026'],
  [14, 1, 'Pemerintah Kota Bogor', 'Diskominfo · 2026'],
  [13, 1, 'Tangsel Bug Bounty', 'Kominfo Tangerang Selatan · 2026'],
  [9, 1, 'Pemerintah Kota Cimahi', 'Diskominfo · 2025'],
  [18, 1, 'Pemerintah Kabupaten Bantul', 'Diskominfo · 2025'],
  [8, 3, 'COMPFEST 18', 'Capture The Flag · 2026'],
  [4, 3, 'Wreck IT 6.0', 'Capture The Flag · 2025'],
  [7, 3, 'Cyber Breaker Development', 'Kompetisi regional · 2026'],
  [20, 3, 'Rise The Ranger 2', 'Cyber Competition · 2026'],
  [6, 3, 'TryHards Launching CTF', 'TryHards Community · 2026'],
  [21, 3, 'Lampung Financial Festival', 'Peserta · 2026'],
]
const $ = (s) => document.querySelector(s)
const library = $('#library')
const viewer = $('#viewer')
const grid = $('.archive-grid')
const paper = $('.paper')
const img = paper.querySelector('img')
const zoom = $('.image-zoom')
const embedded = JSON.parse($('#archive-data')?.textContent || 'null')
export const getImage = (id) => embedded?.[id] || '/arsip/' + String(id).padStart(2, '0') + '.webp'
let selected = records,
  at = 0
function zoomTo(value) {
  paper.classList.toggle('zoomed', value)
  zoom.setAttribute('aria-pressed', String(value))
  zoom.textContent = value ? 'Perkecil' : 'Perbesar'
  paper.scrollTo(0, 0)
}
function show(i) {
  at = (i + selected.length) % selected.length
  const [id, , title, issuer] = selected[at]
  img.src = getImage(id)
  img.alt = title + ' — ' + issuer
  $('#file-title').textContent = title
  $('#issuer').textContent = issuer
  $('#file-position').textContent =
    String(at + 1).padStart(2, '0') + ' / ' + String(selected.length).padStart(2, '0')
  zoomTo(false)
  if (!viewer.open) viewer.showModal()
  cascade([img])
}
function card(record, featured = false) {
  const [id, , title, issuer] = record
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'document'
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-label', 'Lihat ' + title + ' — ' + issuer)
  button.innerHTML =
    '<span class="sheet"><img loading="lazy" alt="" draggable="false"></span><strong></strong><small></small>'
  button.querySelector('img').src = getImage(id)
  button.querySelector('strong').textContent = title
  button.querySelector('small').textContent = issuer
  button.onclick = () => {
    if (featured) selected = shelfItems
    show(selected.indexOf(record))
  }
  return button
}
const byCategory = (i) => (i ? records.filter((row) => row[1] === i) : records)
const search = $('#find-doc')
let currentFilter = 0
function filter(which) {
  currentFilter = which
  const terms = search.value.trim().toLowerCase().split(/\s+/)
  selected = byCategory(which).filter((row) =>
    terms.every((term) => row.slice(2).join(' ').toLowerCase().includes(term)),
  )
  grid.replaceChildren(...selected.map((row) => card(row)))
  if (!selected.length) {
    const empty = document.createElement('p')
    empty.textContent = 'Tidak ada hasil. Coba kata kunci atau kategori lain.'
    empty.setAttribute('role', 'status')
    grid.append(empty)
  }
  document
    .querySelectorAll('.archive-filters button')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(i === which)))
  grid.scrollTop = 0
}
categories.forEach((label, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = () => filter(i)
  $('.archive-filters').append(b)
})
search.addEventListener('input', () => filter(currentFilter))
let shelfItems = records,
  page = 0
const shelfTabs = $('.shelf-tabs')
function renderShelf(n) {
  const pages = Math.ceil(shelfItems.length / 3)
  page = (n + pages) % pages
  const first = page * 3
  const visible = shelfItems.slice(first, first + 3)
  $('.picks').replaceChildren(...visible.map((r) => card(r, true)))
  if (n || shelfTabs.contains(document.activeElement)) cascade($('.picks').children)
  $('.picks').scrollLeft = 0
  $('.shelf-foot span').textContent =
    first + 1 + '–' + (first + visible.length) + ' / ' + shelfItems.length + ' dokumen'
}
categories.forEach((title, i) => {
  const tab = document.createElement('button')
  tab.setAttribute('aria-pressed', String(!i))
  tab.innerHTML = title + ' <sup>' + byCategory(i).length + '</sup>'
  tab.onclick = () => {
    for (const sibling of shelfTabs.children) sibling.setAttribute('aria-pressed', String(sibling === tab))
    shelfItems = byCategory(i)
    renderShelf(0)
  }
  shelfTabs.append(tab)
})
$('.shelf-foot .prev').onclick = () => renderShelf(page - 1)
$('.shelf-foot .next').onclick = () => renderShelf(page + 1)
renderShelf(0)
for (const opener of document.querySelectorAll('[data-archive]')) {
  opener.setAttribute('aria-haspopup', 'dialog')
  opener.addEventListener('click', (event) => {
    event.preventDefault()
    search.value = ''
    filter(0)
    const source = opener.getBoundingClientRect()
    library.showModal()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const folder = opener.matches('[data-model="folder"]')
      const x = folder ? source.left + source.width / 2 : innerWidth / 2
      const y = folder ? source.top + source.height * 0.42 : innerHeight * 0.76
      const cards = [...grid.children].map((el) => [el, el.getBoundingClientRect()])
      sequence(
        cards.map(([el, r], i) => {
          const dx = x - r.left - r.width / 2,
            dy = y - r.top - r.height / 2
          return [
            el,
            [
              {
                transform:
                  'translate(' + dx + 'px,' + dy + 'px) scale(.14) rotate(' + ((i % 5) - 2) * 8 + 'deg)',
                opacity: 0,
              },
              { opacity: 1, offset: 0.34 },
              { transform: 'none', opacity: 1 },
            ],
            i * 22,
            670,
          ]
        }),
      )
    }
    grid.scrollTop = 0
  })
}
for (const modal of [viewer, library]) {
  modal.querySelector('.close-archive').onclick = () => modal.close()
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const { top, bottom, left, right } = modal.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) modal.close()
  })
}
viewer.querySelector('.next').onclick = () => show(at + 1)
viewer.querySelector('.prev').onclick = () => show(at - 1)
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    show(at + (e.key === 'ArrowRight' ? 1 : -1))
  }
})
zoom.onclick = img.onclick = () => zoomTo(!paper.classList.contains('zoomed'))
let touch
paper.addEventListener(
  'touchstart',
  (event) => {
    touch = event.touches.length === 1 && !paper.classList.contains('zoomed') ? event.touches[0] : null
  },
  { passive: true },
)
paper.addEventListener(
  'touchend',
  (event) => {
    if (!touch) return
    const x = event.changedTouches[0].clientX - touch.clientX
    const y = event.changedTouches[0].clientY - touch.clientY
    if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.5) show(at + (x > 0 ? -1 : 1))
    touch = null
  },
  { passive: true },
)
