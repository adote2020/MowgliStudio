import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [
    viteSingleFile(),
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
