// Prepares the icons of the 5 actions, for the texts (see app/src/images/README.md): they are cut out of the top left corner
// of a musician of each action, on a plain cream ground. From the repo root:
//   node scripts/prepare-action-icons.mjs
import sharp from 'sharp'
import path from 'path'

const images = path.join(import.meta.dirname, '../app/src/images')
const cards = { wood: '01', study: '16', crafting: '31', relation: '46', restoration: '61' }
const area = { left: 9, top: 7, width: 66, height: 63 }

for (const [action, card] of Object.entries(cards)) {
  const { data, info } = await sharp(path.join(images, `cards/characters/fr/${card}.webp`)).extract(area).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const ground = [data[0], data[1], data[2]]
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(data[i] - ground[0], data[i + 1] - ground[1], data[i + 2] - ground[2])
    const alpha = Math.min(1, Math.max(0, (distance - 8) / 50))
    // The cream of the ground is taken out of the half transparent edges
    for (let c = 0; c < 3 && alpha > 0; c++) data[i + c] = Math.min(255, Math.max(0, Math.round((data[i + c] - ground[c] * (1 - alpha)) / alpha)))
    data[i + 3] = Math.round(alpha * 255)
  }
  const icon = await sharp(data, { raw: info }).png().toBuffer()
  await sharp(icon).trim({ threshold: 0 }).webp({ lossless: true }).toFile(path.join(images, `icons/action-${action}.webp`))
}
