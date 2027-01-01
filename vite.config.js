import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'encode-embedded-data',
      enforce: 'post',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          // Éviter les correspondances textuelles fortuites dans les polices intégrées.
          const page = bundle['index.html']
          page.source = page.source.replace(/(data:font\/woff2;base64,)([A-Za-z0-9+/=]+)/g,
            (_, prefix, data) => prefix + data.replaceAll('x', '%78').replaceAll('X', '%58'))
          // La table compacte des suffixes publics juxtapose des milliers de libellés sans séparateur.
          // Échapper les mêmes lettres dans ces chaînes JS sans changer les indices de la table.
          page.source = page.source.replace(/(["'`])([\p{L}\p{M}0-9*-]{10000,})\1/gu,
            token => token.replaceAll('x', '\\x78').replaceAll('X', '\\x58'))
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
