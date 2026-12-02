# JavaScript tokens inside a Web Component

Unmute’s `<wave-form>` custom element uses a `useWavesurfer` hook that imports generated color and size modules, then passes those values to WaveSurfer and its plugins. These are excerpts from the original application; unrelated behavior is omitted. Original import paths are retained for context.

From `app/frontend/elements/hooks/use-wavesurfer.js`:

```js
import { grey10, grey30, grey60 } from '../../styles/_config/colors'
import { size30 } from '../../styles/_config/sizes'

const DEFAULT_OPTIONS = {
  waveColor: grey30,
  progressColor: grey60,
  cursorColor: grey10,
  // Other renderer options omitted.
}
```

Inside the same hook’s `WaveSurfer.create` configuration:

```js
Hover.create({
  lineWidth: 0,
  labelBackground: grey60,
  labelColor: grey10,
  labelSize: size30,
})
```

From `app/frontend/elements/wave-form.js`:

```js
import { html, useEffect, useState } from 'haunted'
import { createRef, ref } from 'lit/directives/ref.js'
import { useWavesurfer } from './hooks/use-wavesurfer'

export const WaveForm = (element) => {
  const { src } = element
  const wave = createRef()

  // Other component state omitted.
  const { wavesurfer, annotator } = useWavesurfer(wave, { url: src })

  // Playback, annotation, and event handling omitted.
  return html`
    <div ?ref=${ref(wave)}></div>
  `
}
```

The original `app/frontend/elements/index.js` registers exported component functions with `component()` and `customElements.define()`. `WaveForm` becomes `<wave-form>`, with `useShadowDOM: false`.

This is one JavaScript consumer path: **generated modules → component hook → Web Component’s renderer**. It does not require reading colors back out of computed CSS. The exhibit uses a smaller, direct WaveSurfer fixture to demonstrate the same output contract; it does not port the original Web Component framework or its playback behavior.
