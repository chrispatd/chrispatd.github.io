// One-off: social preview image (1200x630).
import sharp from 'sharp';
const photo = await sharp('src/assets/photo/formal.webp').resize(420, 490, { fit: 'cover', position: 'top' }).png().toBuffer();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#f2efe8"/>
<text x="72" y="120" font-family="Menlo, monospace" font-size="22" fill="#5d5a54" letter-spacing="2">SOFTWARE ENGINEER · FULL-STACK &amp; DEVOPS</text>
<text x="68" y="290" font-family="Helvetica Neue, Arial" font-weight="700" font-size="112" fill="#141414" letter-spacing="-4">Christian</text>
<text x="68" y="400" font-family="Helvetica Neue, Arial" font-weight="700" font-size="112" fill="#141414" letter-spacing="-4">Hendry<tspan fill="#c2410c">.</tspan></text>
<text x="72" y="520" font-family="Menlo, monospace" font-size="24" fill="#5d5a54">Laravel · PostgreSQL · AWS · Docker</text>
<rect x="708" y="70" width="440" height="510" rx="28" fill="#ffffff" opacity="0.6"/>
</svg>`;
await sharp(Buffer.from(svg)).composite([{ input: await sharp(photo).composite([{ input: Buffer.from('<svg width="420" height="490"><rect width="420" height="490" rx="22"/></svg>'), blend: 'dest-in' }]).png().toBuffer(), left: 718, top: 80 }]).png({ compressionLevel: 9 }).toFile('public/og.png');
console.log('og ok');
