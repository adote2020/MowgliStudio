import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'encode-font-data',
      enforce: 'post',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          // Éviter les correspondances textuelles fortuites dans les polices intégrées.
          const page = bundle['index.html']
          page.source = page.source.replace(/(data:font\/woff2;base64,)([A-Za-z0-9+/=]+)/g,
            (_, prefix, data) => prefix + data.replaceAll('x', '%78').replaceAll('X', '%58'))
        },
      },
    },
    {
      name: 'embedded-notices',
      transformIndexHtml(html) {
        const notices = readFileSync(new URL('./NOTICE.txt', import.meta.url), 'utf8')
        return html.replace('</body>', () => '<div hidden><pre>' +
          notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre></div></body>')
      },
    },
  ],
  build: { target: 'es2022' },
})
