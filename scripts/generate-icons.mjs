import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/icons');
fs.mkdirSync(OUT_DIR, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeIconPng(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const rCorner = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Gradient from koha-600 (#2E7D32) to bosphorus-600 (#0F766E)
      const t = (x + y) / (2 * size);
      let r = Math.round(46 * (1 - t) + 15 * t);
      let g = Math.round(125 * (1 - t) + 118 * t);
      let b = Math.round(50 * (1 - t) + 110 * t);
      let a = 255;

      // Soft rounded-rect mask
      const dx = Math.max(rCorner - x, 0, x - (size - 1 - rCorner));
      const dy = Math.max(rCorner - y, 0, y - (size - 1 - rCorner));
      const dist = Math.hypot(dx, dy);
      if (dist > rCorner) {
        a = 0;
      } else if (dist > rCorner - 1.5) {
        a = Math.round(255 * (rCorner - dist) / 1.5);
      }

      // Stylized inner book/courtyard emblem + crisp geometric "KC" blocks
      const nx = x / size;
      const ny = y / size;

      // Outer subtle ring representing Rami Library rectangular courtyard
      const inOuterRect = nx >= 0.16 && nx <= 0.84 && ny >= 0.16 && ny <= 0.84;
      const inInnerRect = nx >= 0.22 && nx <= 0.78 && ny >= 0.22 && ny <= 0.78;
      if (inOuterRect && !inInnerRect) {
        r = Math.round(r * 0.65 + 255 * 0.35);
        g = Math.round(g * 0.65 + 255 * 0.35);
        b = Math.round(b * 0.65 + 255 * 0.35);
      }

      // Draw crisp stylized "K" (left) and "27" bar emblem (right) in white
      const inKStem = nx >= 0.29 && nx <= 0.36 && ny >= 0.31 && ny <= 0.69;
      const inKDiagUp = nx >= 0.34 && nx <= 0.50 && Math.abs((nx - 0.35) + (ny - 0.50)) < 0.045 && ny <= 0.52 && ny >= 0.31;
      const inKDiagDn = nx >= 0.34 && nx <= 0.50 && Math.abs((nx - 0.35) - (ny - 0.50)) < 0.045 && ny >= 0.48 && ny <= 0.69;

      // Stylized "2" / dot motif on right side symbolizing 27
      const inTwoTop = nx >= 0.54 && nx <= 0.71 && ny >= 0.31 && ny <= 0.37;
      const inTwoRight = nx >= 0.65 && nx <= 0.71 && ny >= 0.31 && ny <= 0.51;
      const inTwoMid = nx >= 0.54 && nx <= 0.71 && ny >= 0.46 && ny <= 0.52;
      const inTwoLeft = nx >= 0.54 && nx <= 0.60 && ny >= 0.46 && ny <= 0.69;
      const inTwoBot = nx >= 0.54 && nx <= 0.71 && ny >= 0.63 && ny <= 0.69;

      if (inKStem || inKDiagUp || inKDiagDn || inTwoTop || inTwoRight || inTwoMid || inTwoLeft || inTwoBot) {
        r = 255;
        g = 255;
        b = 255;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(OUT_DIR, 'icon-192.png'), makeIconPng(192));
fs.writeFileSync(path.join(OUT_DIR, 'icon-512.png'), makeIconPng(512));
fs.writeFileSync(path.join(OUT_DIR, 'apple-touch-icon.png'), makeIconPng(180));
console.log('Generated PWA icons in public/icons/');
