import WaveSurfer from './vendor/wavesurfer.js'
import Hover from './vendor/hover.js'
import * as colors from './generated/colors.js'
import { size30 } from './generated/sizes.js'
import comparisonSizes from './comparison-sizes.js'

const $ = selector => document.querySelector(selector)
const semantic = { green: 'success', blue: 'info', red: 'danger' }
const rootStyle = getComputedStyle(document.documentElement)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const reportError = message => {
  $('#demo-error').hidden = false
  $('#demo-error').textContent = `${message} Reload the page to try again.`
}

// Let the changed properties settle in place; never dim or hide the study.
const studyInteraction = { pointer: false, timer: null }
document.addEventListener('pointerdown', event => {
  studyInteraction.pointer = Boolean(event.target.closest('.direction-picker, .study-switcher, .palette-picker, .comparison-controls, #reset-comparison'))
})
document.addEventListener('keydown', () => { studyInteraction.pointer = false })

function stopStudyTransition() {
  clearTimeout(studyInteraction.timer)
  $('#sound-study').classList.remove('is-interpolating')
}
function changeStudy(update, animate = studyInteraction.pointer) {
  clearTimeout(studyInteraction.timer)
  const study = $('#sound-study')
  study.classList.toggle('is-interpolating', animate && !reducedMotion.matches)
  update()
  if (animate && !reducedMotion.matches) {
    studyInteraction.timer = setTimeout(stopStudyTransition, 240)
  }
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) stopStudyTransition()
})

async function start() {
  const response = await fetch('./source.json')
  if (!response.ok) throw new Error('The source tokens could not be loaded.')
  const source = await response.json()
  const wave = WaveSurfer.create({
    container: '#waveform', height: 100, waveColor: colors.green60,
    progressColor: colors.grey60, cursorWidth: 0, barWidth: 2,
    barGap: 2, barRadius: 2, interact: false, normalize: true,
    plugins: [Hover.create({
      lineColor: colors.grey30, labelBackground: colors.grey60,
      labelColor: colors.grey00, labelSize: size30
    })]
  })
  const comparisonResponse = await fetch('./comparisons.json')
  if (!comparisonResponse.ok) throw new Error('The font and scale comparisons could not be loaded.')
  const comparisons = await comparisonResponse.json()
  const comparisonState = { hover: wave.getActivePlugins()[0], labelSize: size30, palette: 'green', id: null }
  const directions = {
    fieldwork: { palette: 'green', face: 'original', scale: 'pronounced', label: 'Fieldwork' },
    signal: { palette: 'blue', face: 'sans', scale: 'gentle', label: 'Signal' }
  }
  function selectDirection(id) {
    const direction = directions[id]
    $(`[name="palette"][value="${direction.palette}"]`).checked = true
    $(`#typeface [value="${direction.face}"]`).checked = true
    $(`#size-scale [value="${direction.scale}"]`).checked = true
    changeStudy(applySelections)
  }
  document.querySelectorAll('[name="direction"]').forEach(input => {
    input.addEventListener('change', () => selectDirection(input.value))
  })
  document.querySelectorAll('.study-switcher button').forEach(button => {
    button.addEventListener('click', () => selectDirection(button.dataset.direction))
  })

  function applyComparison() {
    const scale = $('#size-scale :checked').value
    const id = `${$('#typeface :checked').value}-${scale}`
    const comparison = comparisons[id]
    const sizes = comparisonSizes[scale]
    // These are the actual generated declarations, scoped by the exhibit builder.
    // Load all comparisons once so switching does not wait for a network request.
    if (comparisonState.id !== id) {
      $('#comparison-style').textContent = comparison.css
      comparisonState.id = id
    }
    if (comparisonState.labelSize !== sizes.size30) {
      comparisonState.hover.destroy()
      comparisonState.hover = wave.registerPlugin(Hover.create({
        lineColor: colors.grey30, labelBackground: colors.grey60,
        labelColor: colors.grey00, labelSize: sizes.size30
      }))
      comparisonState.labelSize = sizes.size30
    }
    $('#font-code').textContent = `display: ${comparison.values.font.family.display}\nbase: ${comparison.values.font.family.base}`
    $('#scale-code').textContent = `ratio: ${Number(comparison.scale.ratio.toFixed(3))}\n--size-30: ${comparison.values.size['30']};\n--size-40: ${comparison.values.size['40']}; (fixed base)\n--size-50: ${comparison.values.size['50']};\n--size-60: ${comparison.values.size['60']};\nJS size30 = "${sizes.size30}"`
    $('#comparison-status').textContent = `${$('#typeface :checked').closest('label').querySelector('.option-name').textContent} typography and ${$('#size-scale :checked').closest('label').querySelector('.option-name').textContent.toLowerCase()} rhythm selected.`
  }
  $('#typeface').addEventListener('change', () => changeStudy(applySelections))
  $('#size-scale').addEventListener('change', () => changeStudy(applySelections))
  $('#reset-comparison').addEventListener('click', event => {
    $('#typeface [value="original"]').checked = true
    $('#size-scale [value="pronounced"]').checked = true
    $('[name="palette"][value="green"]').checked = true
    changeStudy(() => {
      $('#opacity').value = 100
      $('#opacity').dispatchEvent(new Event('input'))
      applySelections()
    }, event.detail > 0)
  })
  applyComparison()
  // New exhibit fixture: decoded samples, no recording or playback.
  const samples = Float32Array.from({ length: 1200 }, (_, index) =>
    Math.sin(index * 0.47) * (0.12 + 0.7 * Math.sin(index * 0.012) ** 2)
    * (0.45 + 0.55 * Math.cos(index * 0.031) ** 2)
  )

  function selectPalette(palette) {
    const alias = semantic[palette]
    const channels = rootStyle.getPropertyValue(`--color-${palette}-60`).trim()
    const name = `${palette}60`
    const value = source.palette[palette]['60'].value
    // Map built palettes onto this new study. This does not rewrite generated aliases.
    for (const [property, stop] of [['--selected-color', 60], ['--selected-light', 40], ['--selected-dark', 100]]) {
      document.documentElement.style.setProperty(property, rootStyle.getPropertyValue(`--color-${palette}-${stop}`))
    }
    document.documentElement.style.setProperty('--selected-color', rootStyle.getPropertyValue(`--color-${alias}-medium`))
    $('#source-value').textContent = value
    $('#token-path').textContent = `color.${palette}.60`
    $('#source-code').textContent = `${alias}.medium: ${source.aliases[alias].medium.value}`
    $('#css-code').textContent = `--color-${palette}-60: ${channels};`
    $('#js-code').textContent = `${name} = "${colors[name]}"`
    $('#resolved-alias').textContent = `${alias}Medium resolves to the same color: ${colors[`${alias}Medium`]}`
    $('#trace-source').textContent = value
    $('#trace-alias').textContent = `${alias}.medium ← {color.${palette}.60}`
    $('#trace-css').textContent = `--color-${alias}-medium: ${channels};`
    $('#trace-js').textContent = `${alias}Medium = "${colors[`${alias}Medium`]}"`
    $('#palette-announcement').textContent = `${palette[0].toUpperCase() + palette.slice(1)} palette selected. CSS and waveform colors updated.`
    if (comparisonState.palette !== palette) {
      wave.setOptions({ waveColor: colors[`${alias}Medium`] })
      comparisonState.palette = palette
    }
  }
  function applySelections() {
    // Read every current control together, including during rapid mixed changes.
    selectPalette($('[name="palette"]:checked').value)
    applyComparison()
    let selected = null
    for (const [id, direction] of Object.entries(directions)) {
      const matches = direction.palette === $('[name="palette"]:checked').value
        && direction.face === $('#typeface :checked').value
        && direction.scale === $('#size-scale :checked').value
      $(`[name="direction"][value="${id}"]`).checked = matches
      $(`.study-switcher [data-direction="${id}"]`).setAttribute('aria-pressed', String(matches))
      if (matches) selected = direction
    }
    $('#edition-name').textContent = `${selected?.label || 'Your direction'} / collection study`
  }
  document.querySelectorAll('[name="palette"]').forEach(input => {
    input.addEventListener('change', () => changeStudy(applySelections))
  })
  $('#opacity').addEventListener('input', event => {
    stopStudyTransition()
    const value = Number(event.target.value)
    document.documentElement.style.setProperty('--alpha', value / 100)
    document.documentElement.style.setProperty('--control-ink', rootStyle.getPropertyValue(value < 55 ? '--color-grey-00' : '--color-grey-100'))
    $('#opacity-value').textContent = `${value}%`
  })
  $('#sample-button').addEventListener('click', () => {
    const added = $('#sample-button').getAttribute('aria-pressed') !== 'true'
    $('#sample-button').setAttribute('aria-pressed', String(added))
    $('#sample-label').textContent = added ? 'In your collection' : 'Add to collection'
    $('#collection-icon').setAttribute('d', added ? 'm4 10 4 4 8-8' : 'M10 4v12M4 10h12')
    $('#sample-feedback').textContent = added ? 'Added for this visit only.' : 'A working example, not a live account.'
  })
  $('#save-button').addEventListener('click', () => {
    const saved = $('#save-button').getAttribute('aria-pressed') !== 'true'
    $('#save-button').setAttribute('aria-pressed', String(saved))
    $('#save-button').setAttribute('aria-label', saved ? 'Unsave sound study' : 'Save sound study')
    $('#sample-feedback').textContent = saved ? 'Saved for this visit only.' : 'Sound study unsaved.'
  })
  applySelections()
  await wave.load('', [samples], 12)
}
start().catch(error => {
  reportError(error.message || 'The example could not start.')
  document.querySelectorAll('.study-switcher button, .direction-picker input, .palette-picker input, .comparison-controls input, #reset-comparison, .study-controls button, #save-button, #opacity').forEach(control => { control.disabled = true })
})
