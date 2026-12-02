import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import * as colors from '../generated/colors.js'
import * as sizes from '../generated/sizes.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = file => readFileSync(join(root, file), 'utf8')
const json = file => JSON.parse(read(file))
const css = read('generated/_variables.scss')
const generated = json('generated/variables.json')
const baseline = json('test/fixtures/original-values.json')
const flatten = (object, prefix = '') => Object.entries(object).flatMap(([key, value]) => {
  const path = prefix ? `${prefix}.${key}` : key
  return typeof value === 'object' ? flatten(value, path) : [[path, value]]
})

test('all 75 resolved values preserve the original Unmute baseline', () => {
  assert.equal(flatten(generated).length, 75)
  assert.deepEqual(generated, baseline)
})

test('CSS channels and complete JS colors represent every palette and semantic color', () => {
  for (const [path, value] of flatten(generated.color)) {
    const property = `--color-${path.replaceAll('.', '-')}`.toLowerCase()
    const name = path.split('.').map((part, index) => index ? part[0].toUpperCase() + part.slice(1) : part).join('')
    assert.equal(colors[name], value, name)
    assert.ok(css.includes(`${property}: ${value.slice(4, -1)};`), property)
  }
})

test('file filters keep breakpoint, Sass, color, and size output contracts separate', () => {
  const breakpoints = read('generated/_breakpoints.scss')
  assert.equal((breakpoints.match(/\$screens-/g) || []).length, 4)
  assert.doesNotMatch(breakpoints, /\$(?:color|size|font|border)-/)
  assert.doesNotMatch(read('generated/_sass-variables.scss'), /\$screens-/)
  assert.match(read('generated/_sass-variables.scss'), /\$color-green-60: #42d294;/)
  assert.equal(Object.keys(colors).length, 46)
  assert.equal(Object.keys(sizes).length, 13)
  assert.equal(sizes.size30, baseline.size['30'])
})

test('Sass and actual UnoCSS utilities compile the shared 50em breakpoint and scales', () => {
  const sass = read('dist/style.css')
  const uno = read('dist/uno.css')
  assert.match(sass, /@media\s*\(min-width:\s*50em\)/)
  assert.match(uno, /@media\s*\(min-width:\s*50em\)/)
  assert.match(uno, /\.p-40\{padding:1rem;/)
  assert.match(uno, /\.rounded-md\{border-radius:0.5rem;/)
  assert.match(uno, /\.bg-grey-90\{/)
})

test('changing a primitive propagates through aliases and every relevant output', () => {
  // Copy only the extraction into a disposable fixture. Never mutate source tokens.
  const temp = mkdtempSync(join(tmpdir(), 'unmute-token-test-'))
  try {
    cpSync(join(root, 'design'), join(temp, 'design'), { recursive: true })
    const file = join(temp, 'design/tokens/color/pallette.json')
    const palette = JSON.parse(readFileSync(file, 'utf8'))
    palette.color.green['60'].value = '#000000'
    writeFileSync(file, JSON.stringify(palette))
    execFileSync(process.execPath, [join(temp, 'design/build.cjs')], {
      cwd: tmpdir(), env: { ...process.env, NODE_PATH: join(root, 'node_modules') }, stdio: 'pipe'
    })
    const output = JSON.parse(readFileSync(join(temp, 'generated/variables.json'), 'utf8'))
    assert.equal(output.color.green['60'], 'hsl(0, 0%, 0%)')
    assert.equal(output.color.success.medium, output.color.green['60'])
    const changedCSS = readFileSync(join(temp, 'generated/_variables.scss'), 'utf8')
    assert.match(changedCSS, /--color-success-medium: 0, 0%, 0%;/)
    assert.match(readFileSync(join(temp, 'generated/colors.js'), 'utf8'), /successMedium = "hsl\(0, 0%, 0%\)"/)
    assert.match(readFileSync(join(temp, 'generated/_sass-variables.scss'), 'utf8'), /\$color-success-medium: #000000;/)
    assert.equal(generated.color.green['60'], baseline.color.green['60'])
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test('generation is byte-for-byte reproducible and independent of caller working directory', () => {
  const before = Object.fromEntries(readdirSync(join(root, 'generated')).map(name => [name, read(`generated/${name}`)]))
  execFileSync(process.execPath, [join(root, 'design/build.cjs')], { cwd: tmpdir(), stdio: 'pipe' })
  for (const [name, contents] of Object.entries(before)) {
    assert.equal(read(`generated/${name}`), contents, name)
    assert.doesNotMatch(contents, /Generated on/)
  }
})

test('all local demo links and module imports exist in the static build', () => {
  const paths = [...read('dist/index.html').matchAll(/(?:href|src)="\.\/([^"#]+)"/g)].map(match => match[1])
  paths.push(...[...read('dist/app.js').matchAll(/from '\.\/([^']+)'/g)].map(match => match[1]), 'source.json')
  for (const path of paths) assert.ok(readFileSync(join(root, 'dist', path)).length, path)
})

test('comparison fixtures preserve the baseline and isolate font and scale changes', () => {
  const comparisons = json('dist/comparisons.json')
  assert.equal(Object.keys(comparisons).length, 9)
  assert.deepEqual(comparisons['original-original'].values, baseline)
  for (const comparison of Object.values(comparisons)) {
    assert.deepEqual(comparison.values.color, baseline.color)
    assert.deepEqual(comparison.values.screens, baseline.screens)
    assert.deepEqual(comparison.values.border, baseline.border)
  }
  assert.equal(json('design/tokens/size/size.json').size['40'].value, '1rem')
  assert.match(json('design/tokens/font/font.json').font.family.display.value, /SportingGrotesque/)
})

test('font and size source edits reach CSS, JSON, and JavaScript comparison outputs', async () => {
  const comparisons = json('dist/comparisons.json')
  for (const [id, comparison] of Object.entries(comparisons)) {
    const css = read(`dist/comparisons/${id}/study.css`)
    assert.equal(comparison.css, css)
    const sizes = await import(`../dist/comparisons/${id}/sizes.js`)
    assert.match(css, /\.sound-study\s*\{/)
    assert.doesNotMatch(css, /:root\s*\{/)
    assert.ok(css.includes(`--font-family-display: ${comparison.fontSource.display.value};`), id)
    for (const [key, token] of Object.entries(comparison.sizeSource)) {
      assert.equal(sizes[`size${key}`], token.value, `${id}: size${key}`)
      assert.equal(comparison.values.size[key], token.value)
      assert.ok(css.includes(`--size-${key}: ${token.value};`))
    }
  }
  assert.equal(comparisons['mono-gentle'].values.size['40'], '1rem')
  assert.equal(comparisons['sans-pronounced'].values.size['40'], '1rem')
  assert.match(comparisons['mono-gentle'].values.font.family.display, /ui-monospace/)
  assert.equal(comparisons['mono-gentle'].values.size['50'], '1.125rem')
  assert.equal(comparisons['sans-pronounced'].values.size['50'], '1.333rem')
  // A changed ratio moves smaller and larger stops in opposite directions.
  assert.ok(parseFloat(comparisons['mono-gentle'].values.size['30']) > .8)
  assert.ok(parseFloat(comparisons['mono-gentle'].values.size['60']) < 1.563)
  for (const comparison of Object.values(comparisons)) {
    assert.equal(comparison.values.size['0'], '0rem')
    assert.equal(comparison.values.size['40'], '1rem')
  }
})
