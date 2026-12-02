// Exhibit-only visual tests. Reuse the original pipeline against disposable inputs.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

export function buildComparisons() {
  const root = process.cwd()
  const originalFont = JSON.parse(readFileSync('design/tokens/font/font.json', 'utf8'))
  const originalSizes = JSON.parse(readFileSync('design/tokens/size/size.json', 'utf8'))
  const faces = {
    original: null,
    sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    mono: 'ui-monospace, SFMono-Regular, Consolas, monospace'
  }
  // The original scale is approximately 1.25^step around size.40 = 1rem.
  // Preserve the original rounding; alternatives change the intervals, not the base.
  const scales = { gentle: 1.125, original: 1.25, pronounced: 4 / 3 }
  const steps = { '5': -6, '10': -3, '20': -2, '30': -1, '40': 0,
    '50': 1, '60': 2, '70': 3, '80': 4, '90': 5, '100': 6, '110': 7 }
  const manifest = {}
  const temp = mkdtempSync(join(tmpdir(), 'unmute-comparisons-'))
  try {
    cpSync('design', join(temp, 'design'), { recursive: true })
    for (const [face, family] of Object.entries(faces)) {
      for (const [scale, ratio] of Object.entries(scales)) {
        const fonts = structuredClone(originalFont)
        if (family) {
          fonts.font.family.display.value = family
          fonts.font.family.base.value = family
        }
        const sizes = structuredClone(originalSizes)
        if (scale !== 'original') {
          for (const [key, step] of Object.entries(steps)) {
            sizes.size[key].value = `${Number((ratio ** step).toFixed(3))}rem`
          }
        }
        writeFileSync(join(temp, 'design/tokens/font/font.json'), JSON.stringify(fonts))
        writeFileSync(join(temp, 'design/tokens/size/size.json'), JSON.stringify(sizes))
        execFileSync(process.execPath, [join(temp, 'design/build.cjs')], {
          cwd: temp, env: { ...process.env, NODE_PATH: resolve('node_modules') }, stdio: 'pipe'
        })
        const id = `${face}-${scale}`
        const destination = join(root, 'dist/comparisons', id)
        mkdirSync(destination, { recursive: true })
        cpSync(join(temp, 'generated'), destination, { recursive: true })
        // Scope generated custom properties to the study; keep the exhibit shell stable.
        const css = readFileSync(join(destination, '_variables.scss'), 'utf8')
        writeFileSync(join(destination, 'study.css'), css.replace(':root {', '.sound-study {'))
        manifest[id] = {
          css: css.replace(':root {', '.sound-study {'),
          scale: { ratio, anchor: 'size.40', base: '1rem' },
          fontSource: fonts.font.family,
          sizeSource: sizes.size,
          values: JSON.parse(readFileSync(join(destination, 'variables.json'), 'utf8'))
        }
      }
    }
    // Faithful compact specimens: reuse the same generated declarations as the study.
    writeFileSync('dist/direction-specimens.css', [
      ['fieldwork', 'original-pronounced'], ['signal', 'sans-gentle']
    ].map(([direction, id]) => manifest[id].css.replace('.sound-study {',
      `.direction-specimen[data-direction="${direction}"] {`)).join('\n'))
    writeFileSync('dist/comparisons.json', JSON.stringify(manifest))
    writeFileSync('dist/comparison-sizes.js',
      Object.keys(scales).map(scale => `import * as ${scale} from './comparisons/original-${scale}/sizes.js'`).join('\n')
      + '\nexport default { gentle, original, pronounced }\n')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
