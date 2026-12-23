// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const root = fileURLToPath(new URL('../../', import.meta.url))
const src = path.join(root, 'apps/app-frontend/src/assets/faye')
const dst = path.join(root, 'apps/app/icons')
const asset = await fs.readFile(path.join(src, 'mark.svg'))
const raster = (n) => sharp(asset, { density: 192 }).resize(n, n).png().toBuffer()
const sizes = [16, 24, 32, 48, 64, 128, 256]
const bits = await Promise.all(sizes.map(raster))
const table = Buffer.alloc(6 + 16 * sizes.length)
table.writeUInt16LE(1, 2)
table.writeUInt16LE(sizes.length, 4)
let start = table.length
for (const [i, n] of sizes.entries()) {
    const offset = 6 + 16 * i
    table[offset] = table[offset + 1] = n % 256
    table.writeUInt16LE(1, offset + 4)
    table.writeUInt16LE(32, offset + 6)
    table.writeUInt32LE(bits[i].length, offset + 8)
    table.writeUInt32LE(start, offset + 12)
    start += bits[i].length
}
const ico = Buffer.concat([table, ...bits])
for (const filename of ['icon.ico', 'favicon.ico']) await fs.writeFile(path.join(dst, filename), ico)
for (const n of [32, 64, 128, 256, 512]) {
    const name = n === 512 ? 'icon.png' : n === 256 ? '128x128@2x.png' : n+'x'+n+'.png'
    await fs.writeFile(path.join(dst, name), await raster(n))
}
await fs.writeFile(path.join(src, 'mark.png'), await raster(256))
