// One-off: prepare screenshots and photos from raw sources.
import sharp from 'sharp';
const [porto, shots] = process.argv.slice(2);
const out = 'src/assets';

async function blurRegions(input, regions, crop) {
  let base = sharp(input);
  if (crop) base = base.extract(crop);
  const buf = await base.png().toBuffer();
  const overlays = [];
  for (const r of regions) {
    const piece = await sharp(buf).extract(r).blur(r.sigma ?? 18).toBuffer();
    overlays.push({ input: piece, left: r.left, top: r.top });
  }
  return sharp(buf).composite(overlays);
}

// MHS: hide real school name and logo
await (await blurRegions(`${porto}/MHS.png`, [{ left: 40, top: 25, width: 470, height: 115, sigma: 14 }]))
  .webp({ quality: 90 }).toFile(`${out}/work/mhs-dashboard.webp`);

// PLN: crop Herd badge, blur unit scores on map and table
await (await blurRegions(`${porto}/PLN D-MOVEMENT.png`, [
  { left: 629, top: 667, width: 1727, height: 1000, sigma: 10 },
  { left: 3070, top: 470, width: 245, height: 1340, sigma: 14 },
], { left: 0, top: 0, width: 3420, height: 1840 })).webp({ quality: 90 }).toFile(`${out}/work/pln-infografis.webp`);

for (const [src, dst] of [
  ['lokerja-dashboard', 'lokerja-dashboard'], ['lokerja-applications', 'lokerja-board'], ['lokerja-analytics', 'lokerja-analytics'],
  ['pkbm-akademik-kalender', 'pkbm-calendar'], ['pkbm-dashboard', 'pkbm-dashboard'],
]) await sharp(`${shots}/${src}.png`).webp({ quality: 90 }).toFile(`${out}/work/${dst}.webp`);

// Formal photo: replace saturated red backdrop with a soft neutral, feathered mask
const { data, info } = await sharp(`${porto}/formal.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const ch = info.channels;
const mask = Buffer.alloc(info.width * info.height);
for (let i = 0, p = 0; i < data.length; i += ch, p++) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const redness = r - Math.max(g, b);
  mask[p] = redness > 110 && g < 90 ? 255 : redness > 80 && g < 110 ? 128 : 0;
}
const soft = await sharp(mask, { raw: { width: info.width, height: info.height, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
const bg = [226, 228, 232];
for (let i = 0, p = 0; i < data.length; i += ch, p++) {
  const a = soft[p] / 255;
  for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - a) + bg[c] * a);
}
await sharp(data, { raw: { width: info.width, height: info.height, channels: ch } })
  .extract({ left: 0, top: 80, width: 960, height: 1120 }).webp({ quality: 88 }).toFile(`${out}/photo/formal.webp`);
await sharp(`${porto}/non formal.jpg`).webp({ quality: 92 }).toFile(`${out}/photo/casual.webp`);
console.log('done');
