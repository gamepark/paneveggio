// Prepares the background of the app (see app/src/images/README.md): the workshop of the Master Luthier, without text nor
// logo, from the left part of the illustration of the board. From the repo root:
//   node scripts/prepare-background.mjs
import sharp from 'sharp'
import path from 'path'

const images = path.join(import.meta.dirname, '../app/src/images')
const area = { left: 0, top: 100, width: 1168, height: 657 }
const { data, info } = await sharp(path.join(images, 'boards/master.webp')).extract(area).removeAlpha().raw().toBuffer({ resolveWithObject: true })

// The line between the first 2 places of the board is replaced by what is on each side of it.
const from = 698
const to = 722
for (let y = 0; y < info.height; y++) {
  const at = (x, channel) => (y * info.width + x) * info.channels + channel
  for (let channel = 0; channel < info.channels; channel++) {
    const start = data[at(from, channel)]
    const end = data[at(to, channel)]
    for (let x = from + 1; x < to; x++) data[at(x, channel)] = Math.round(start + ((end - start) * (x - from)) / (to - from))
  }
}

// Everything in the brown of the wood: the yellow of the window turns olive green under the dark overlay of the app. The
// light of the window is lowered too, or its panes would draw a grid behind the table.
const darkest = [38, 20, 9]
const lightest = [196, 128, 66]
for (let i = 0; i < data.length; i += info.channels) {
  const light = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255
  const level = light < 0.5 ? light * 1.3 : 0.65 + (light - 0.5) * 0.5
  for (let channel = 0; channel < 3; channel++) data[i + channel] = Math.round(darkest[channel] + (lightest[channel] - darkest[channel]) * level)
}

await sharp(data, { raw: info })
  .resize(1920, 1080, { kernel: 'lanczos3' })
  .blur(1.5)
  .webp({ quality: 88 })
  .toFile(path.join(images, 'workshop.webp'))
