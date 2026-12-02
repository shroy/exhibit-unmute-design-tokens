// The token-to-theme mapping is retained from Unmute's uno.config.ts.
// HTML extraction replaces the application-specific HAML extractor.
import { readFileSync } from 'node:fs'
import presetUno from '@unocss/preset-uno'
const { color, screens, size, border, font } = JSON.parse(
  readFileSync(new URL('../generated/variables.json', import.meta.url), 'utf8')
)
export default {
  presets: [presetUno()],
  theme: {
    colors: color,
    breakpoints: screens,
    spacing: size,
    borderRadius: border.radius,
    fontWeight: font.weight,
    fontFamily: Object.fromEntries(Object.entries(font.family).map(([key, value]) => [key, value.split(', ')])),
    fontSize: {
      sm: [size['30'], '1.25'],
      base: [size['40'], '1.5'],
      lg: [size['50'], '1.5'],
      xl: [size['60'], '1.5'],
      '2xl': [size['70'], '1.5'],
      '3xl': [size['80'], '1.5'],
      '4xl': [size['90'], '1.5'],
      '5xl': [size['100'], '1.5'],
      '6xl': [size['110'], '1.5']
    }
  }
}
