import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { compile } from 'sass'
import { createGenerator } from '@unocss/core'
import unoConfig from '../demo/uno.config.mjs'
import { buildComparisons } from './build-comparisons.mjs'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist/vendor', { recursive: true })
cpSync('demo/index.html', 'dist/index.html')
cpSync('demo/app.js', 'dist/app.js')
cpSync('demo/assets', 'dist/assets', { recursive: true })
cpSync('generated', 'dist/generated', { recursive: true })
cpSync('node_modules/wavesurfer.js/dist/wavesurfer.esm.js', 'dist/vendor/wavesurfer.js')
cpSync('node_modules/wavesurfer.js/dist/plugins/hover.esm.js', 'dist/vendor/hover.js')
cpSync('node_modules/wavesurfer.js/LICENSE', 'dist/vendor/WaveSurfer-LICENSE.txt')
writeFileSync('dist/style.css', compile('demo/style.scss', { style: 'compressed' }).css)
const uno = await createGenerator(unoConfig)
const { css } = await uno.generate(readFileSync('demo/index.html', 'utf8'))
writeFileSync('dist/uno.css', css)
const sourceFiles = ['design/build.cjs', 'design/config.json', 'design/tokens/color/base.json',
  'design/tokens/color/pallette.json', 'design/tokens/font/font.json', 'design/tokens/size/size.json', 'scripts/build-comparisons.mjs', 'demo/uno.config.mjs', 'demo/style.scss', 'demo/app.js', 'docs/original-consumer.md', 'README.md']
for (const file of sourceFiles) {
  mkdirSync(resolve('dist/source', file, '..'), { recursive: true })
  cpSync(file, resolve('dist/source', file))
}
writeFileSync('dist/source.json', JSON.stringify({
  palette: JSON.parse(readFileSync('design/tokens/color/pallette.json', 'utf8')).color,
  aliases: JSON.parse(readFileSync('design/tokens/color/base.json', 'utf8')).color
}))
buildComparisons()
console.log('Built dist/ with original tokens, compiled Sass, UnoCSS, and local WaveSurfer.')
