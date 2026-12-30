// The severity labels: their text stays readable on its fill, and neighbours in the scale never look alike.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8')
const SEVS = ['critical', 'high', 'medium', 'low', 'info']
const token = (name) => { const m = css.match(new RegExp(`--${name}: light-dark\\((#\\w{6}), (#\\w{6})\\)`)); assert.ok(m, `--${name}`); return { light: m[1], dark: m[2] } }
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
const lum = (hex) => { const [r, g, b] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const oklab = (hex) => {
  const [r, g, b] = linear(hex)
  const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0514 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt)
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
}
const apart = (a, b) => 100 * Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i]))

for (const theme of ['light', 'dark']) {
  test(`${theme}: a severity's name reads at 4.5:1 or more on its fill`, () => {
    for (const s of SEVS) assert.ok(contrast(token(`sev-${s}`)[theme], token(`on-sev-${s}`)[theme]) >= 4.5, s)
  })
  test(`${theme}: neighbouring severities differ clearly (the first palette's critical and high were 7 apart)`, () => {
    SEVS.slice(1).forEach((s, i) => { const d = apart(token(`sev-${SEVS[i]}`)[theme], token(`sev-${s}`)[theme]); assert.ok(d >= 10, `${SEVS[i]} and ${s}: ${d.toFixed(1)}`) })
  })
}
