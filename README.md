# Unmute — Design tokens in practice

One design decision, translated for component CSS, Sass, utility classes, and JavaScript consumers inside Web Components.

The experiment began around 2018–2020 while I was thinking through the Provide rebrand. I was exploring how to translate a Figma plugin’s JSON output into shared token code for different frameworks, reducing the repeated work of translating the same design decisions for each consumer. Unmute was my testbed for colors, typography, and shared scales. This repository extracts the **JSON-to-code portion** of that experiment; the Figma plugin and export step are not included.


## Run locally

Node.js 22 or later; no application services, credentials, or global tools required.

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:4173>. `npm run dev` builds once and serves locally; after source changes, stop and rerun it. `PORT=4174 npm run dev` selects another port.

```sh
npm run tokens  # Generate all six token outputs
npm test        # Build the exhibit and verify architectural behavior
npm run build  # Produce a self-contained static site in dist/
```

## The architecture

There are 75 tokens in seven JSON files: palette colors and semantic aliases, a shared size scale, font families and weights, radii, and breakpoints.

```mermaid
flowchart LR
  D[Figma plugin: JSON export] -. "Upstream step; not included" .-> T
  T[JSON tokens + aliases] --> S[Style Dictionary]
  S --> C[CSS: HSL channels]
  S --> V[Sass: values + breakpoints]
  S --> J[JS: named color + size exports]
  S --> N[JSON: nested values]
  C --> UI[Component styles]
  V --> SC[Sass integrations + media queries]
  J --> W[Web Components]
  W --> R[WaveSurfer + plugins]
  N --> U[UnoCSS theme]
```

| Generated file | Contract | Original consumer |
| --- | --- | --- |
| `_variables.scss` | CSS custom properties, with unwrapped HSL color channels | Component styles |
| `_sass-variables.scss` | Sass values, excluding breakpoints; colors remain hex | Tom Select customization |
| `_breakpoints.scss` | Only breakpoint variables | Component media queries |
| `colors.js` | Named exports of complete HSL strings | `<wave-form>` Web Component’s WaveSurfer options |
| `sizes.js` | Named exports of rem sizes | Same component’s WaveSurfer hover label |
| `variables.json` | Nested, resolved values | UnoCSS theme |

Outputs are generated into `generated/`. They are ignored by Git and regenerated during builds.

## Three decisions to inspect

**Representations follow consumers.** The original [custom transform](design/build.cjs) runs after `color/hsl` and strips the wrapper for CSS. A component can write `hsl(var(--color-green-60), 0.8)` without defining another token. JavaScript consumers receive `"hsl(154, 62%, 54%)"`, a complete string usable by a renderer. The transform is transitive, so semantic aliases receive the same treatment.

The JavaScript exports also supply Web Components. Unmute’s `<wave-form>` Web Component uses a hook that imports generated colors and sizes for WaveSurfer and its plugins. [Original consumer excerpts](docs/original-consumer.md) show the imports, renderer options, and component connection.

**One source supplies different styling tools.** The [output configuration](design/config.json) uses four category filters and built-in formats. Sass integrations need compile-time values; component styles use runtime custom properties. Breakpoints are emitted separately for media queries, where CSS custom properties cannot substitute for breakpoint values.

**Utility classes share the scales.** The [UnoCSS mapping](demo/uno.config.mjs) takes generated JSON rather than maintaining a second palette or spacing scale. The exhibit compiles real utilities and a Sass media query, both using the same `50em` breakpoint.

## Explore the demonstration

Start with two deliberately composed exhibit directions: **Fieldwork** pairs the existing green palette with Sporting Grotesque and pronounced intervals, giving the collection an editorial voice. **Signal** pairs blue with system sans and subtle intervals, reducing hierarchy and tightening the control area. These are new reconstructions, not historical Provide brand proposals. The two specimens show the same interface fragment using the actual generated font and scale declarations. A compact direction switch stays beside the full study as you scroll. Open “Tune the direction” to change individual inputs.

The same content exposes the consequences in collection typography, a record sleeve, a dense track list, controls, and a real WaveSurfer renderer. A visible trace follows a palette value through its semantic alias into CSS channels and a complete JavaScript string. The button can choose opacity locally; the renderer receives a color value through its API. All four consumer contracts—CSS, Web Components, Sass, and UnoCSS—remain visible beneath the study.

This smaller fixture demonstrates the renderer contract directly; it does not port the original Web Component. The waveform uses deterministic synthetic samples, with no recording or playback. The disclosure contains source values and a Sass/UnoCSS breakpoint comparison. No historical adoption, time savings, or rebrand outcome is claimed.

The original scale is approximately a 1.25 progression around `size.40 = 1rem`; it includes smaller stops below that base and larger stops above it. Changing the ratio changes the relationships between sizes, rather than zooming the interface. The study uses that same progression for type hierarchy, horizontal spacing, and vertical stacks; numeric values are available under “Look underneath”. Original rounding and the zero stop are preserved.

The comparison controls are new for this exhibit. [The comparison builder](scripts/build-comparisons.mjs) edits disposable copies of the font and size token inputs and runs the original pipeline for all nine combinations. The browser loads those prebuilt CSS and JavaScript outputs; it does not edit source files or run a live build. Font alternatives use system fonts, so their precise letterforms vary by platform. The exhibit shell stays fixed to make changes in the study easier to compare. To try a source change, edit [the palette](design/tokens/color/pallette.json), then rerun `npm run dev`.

## Boundaries and trade-offs

The exhibit’s green/blue/red selector reuses the original `success`/`info`/`danger` aliases. Switching its accent therefore also switches status roles. This demonstrates palette reuse, not complete brand theming. I would introduce a separate brand-accent role before offering theme changes, so success and danger could retain their meanings independently of the brand.

Aliases are resolved at build time, so overriding a primitive CSS property does not update its semantic aliases. Many original components used palette values directly; this was not a complete semantic theming system. The custom transform assumes comma-separated `hsl(...)` strings and an exact source path exclusion. Those assumptions are preserved, not generalized. CSS and JS outputs also do not form a runtime theme synchronization mechanism.

## What I would change next

If expanding this into a complete theming system, I would first give component roles a consistent semantic layer: direct palette references and build-time aliases currently make a brand change incomplete. I would separate typography and spacing scales only if testing showed they needed to evolve independently; this experiment intentionally shares one progression.

## Original work and extraction changes

I independently designed and implemented the original pipeline without AI assistance. Unmute was an experimental side project; this is a focused engineering case study drawn from that work. AI assistance was used to prepare this standalone extraction, its demonstration, documentation, and tests.

The original token files are unchanged; comparison inputs are edited only in temporary copies. The transform, filters, output formats, and transform ordering are retained from Unmute, using its locked Style Dictionary version, 3.9.2.

Extraction changes: the build entry point uses `.cjs`, anchors its working directory, redirects outputs, and suppresses timestamp headers for deterministic generation. The UnoCSS theme mapping is adapted to plain HTML with an explicit preset; Rails/Vite and HAML extraction are omitted. The button adapts the original component's token pattern; the two composed directions, collection study, waveform fixture, inspector, responsive examples, font and scale comparisons, build scripts, tests, and CI are new. The original Unmute logo and Sporting Grotesque display font are reused. Sporting Grotesque is by Lucas Le Bihan; its SIL Open Font License and copyright notice are bundled in [demo/assets](demo/assets). The record-sleeve artwork is new vector geometry, not original product artwork.

The [tests](test/pipeline.test.mjs) check original-value parity, alias propagation, output boundaries, consumer compilation, and reproducible generation. The [baseline fixture](test/fixtures/original-values.json) preserves the original generated JSON values for comparison.
