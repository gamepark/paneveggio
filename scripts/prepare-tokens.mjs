// Draws the tokens: there is no publisher file for them (see app/src/images/README.md). From the repo root:
//   node scripts/prepare-tokens.mjs [output folder]
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'

const dst = process.argv[2] ?? path.join(import.meta.dirname, '../app/src/images/tokens')
const save = async (img, out) => fs.writeFileSync(path.join(dst, out), await img.webp({ lossless: true, effort: 6 }).toBuffer())
const scale = (hex, k) =>
  '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')
const SHADOW = '#1A1107'
const BLUR = 7

// ---------------------------------------------------------------- Tokens: wooden cylinders
// As wide as a violin slot of a musician card (13.5 mm → 135 px at 100 px/cm) and 6 mm thick, seen from above with
// a slight tilt (30° from the vertical): the top face is an ellipse 135 × 117 px, and 30 px of the side show under it.
// Colours of the game: Violin = dark colour, Lutherie = matching light colour, Note = black.
// A thin piece casts the light shadow of the game-park skill (dilation 2 px, Gaussian σ 7 px, opacity 0.36, tint
// #1A1107), baked in with no offset.
const DIAMETER = 135
const THICKNESS = 60
const TILT = (30 * Math.PI) / 180
const RX = DIAMETER / 2
const RY = Math.round(RX * Math.cos(TILT) * 2) / 2 // 58.5
const SIDE = Math.round(THICKNESS * Math.sin(TILT)) // 30
const MARGIN = 24 // shadow: 2 px dilation + ~3σ
const WIDTH = DIAMETER + 2 * MARGIN // 183
const HEIGHT = 2 * RY + SIDE + 2 * MARGIN // 195
const CX = WIDTH / 2
const TOP = MARGIN + RY // centre of the top face
const BOTTOM = TOP + SIDE // centre of the bottom face
// Outline of the cylinder: the back half of the top face, down the sides, the front half of the bottom face.
const outline = `M${CX - RX},${TOP} A${RX},${RY} 0 0 1 ${CX + RX},${TOP} V${BOTTOM} A${RX},${RY} 0 0 1 ${CX - RX},${BOTTOM} Z`
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${body}</svg>`

const cylinderShadow = await sharp(
  Buffer.from(svg(`<g opacity=".36"><path d="${outline}" fill="${SHADOW}" stroke="${SHADOW}" stroke-width="4" stroke-linejoin="round"/></g>`))
)
  .blur(BLUR)
  .png()
  .toBuffer()

const cylinder = color =>
  svg(`
  <defs>
    <linearGradient id="side" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${scale(color, 0.5)}"/>
      <stop offset=".3" stop-color="${scale(color, 0.82)}"/>
      <stop offset=".65" stop-color="${scale(color, 0.66)}"/>
      <stop offset="1" stop-color="${scale(color, 0.42)}"/>
    </linearGradient>
    <radialGradient id="light" cx="36%" cy="28%" r="80%">
      <stop offset="0" stop-color="#fff" stop-opacity=".18"/>
      <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".1"/>
    </radialGradient>
    <linearGradient id="edge" x1="0" x2="0" y1="0" y2="1">
      <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".55"/>
    </linearGradient>
  </defs>
  <path d="${outline}" fill="url(#side)"/>
  <ellipse cx="${CX}" cy="${TOP}" rx="${RX}" ry="${RY}" fill="${color}"/>
  <ellipse cx="${CX}" cy="${TOP}" rx="${RX}" ry="${RY}" fill="url(#light)"/>
  <ellipse cx="${CX}" cy="${TOP}" rx="${RX - 0.75}" ry="${RY - 0.75}" fill="none" stroke="url(#edge)" stroke-width="1.5"/>`)

const colors = {
  green: ['#1d6b38', '#5fcf8e'],
  orange: ['#b5581c', '#f3cd4a'],
  red: ['#b0222c', '#ec94c4'],
  blue: ['#17717a', '#86d4ec']
}
for (const [color, [dark, light]] of Object.entries(colors)) {
  await save(sharp(cylinderShadow).composite([{ input: Buffer.from(cylinder(dark)) }]), `violin-${color}.webp`)
  await save(sharp(cylinderShadow).composite([{ input: Buffer.from(cylinder(light)) }]), `lutherie-${color}.webp`)
}

// The Note tokens are the same cylinders, black.
await save(sharp(cylinderShadow).composite([{ input: Buffer.from(cylinder('#2b2b2b')) }]), 'note.webp')

console.log(`Tokens written to ${dst}`)
