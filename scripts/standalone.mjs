// Bundle a second version which can be opened over file:// without a server.
import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

const result = await build({
  configFile: false,
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 2_000_000,
    rollupOptions: { output: { inlineDynamicImports: true } },
    chunkSizeWarningLimit: 1000,
  },
})
const js = result.output.find((file) => file.type === 'chunk').code
const css = result.output.find((file) => file.fileName.endsWith('.css')).source
let html = result.output
  .find((file) => file.fileName === 'index.html')
  .source.replace(/<script [^>]*src=[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script></body>',
  )
for (const name of [
  'nga.svg',
  'icon.svg',
  'hash.svg',
  'url.svg',
  'naura-crt.webp',
  'hunters.png',
  'ghifari.webp',
  'netvora.webp',
  'celahlab.webp',
  'coffeskill.webp',
]) {
  const mime = name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.png') ? 'image/png' : 'image/webp'
  const bytes = await readFile('public/' + name)
  html = html.replaceAll('/' + name, 'data:' + mime + ';base64,' + bytes.toString('base64'))
}
const archive = []
for (let i = 0; i < 25; i++) {
  const name = 'public/arsip/' + String(i).padStart(2, '0') + '.webp'
  archive.push('data:image/webp;base64,' + (await readFile(name)).toString('base64'))
}
html = html.replace(
  '<body>',
  () => '<body><script type="application/json" id="archive-data">' + JSON.stringify(archive) + '</script>',
)
const licenses = await readFile('public/LICENSES.txt', 'utf8')
html = html.replace(
  '</body>',
  () => '<script type="text/plain" id="licenses">' + licenses + '</script></body>',
)
await writeFile('Portofolio-Naura.html', html)
console.log('Portofolio-Naura.html siap dibuka secara luring.')
