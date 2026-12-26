// Original acoustic wave & ear-check icon for Hearing Hz Test.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function blend(bg, fg, alpha) {
  const br = (bg >> 16) & 255, bgc = (bg >> 8) & 255, bb = bg & 255;
  const fr = (fg >> 16) & 255, fgc = (fg >> 8) & 255, fb = fg & 255;
  const r = Math.round(br * (1 - alpha) + fr * alpha);
  const g = Math.round(bgc * (1 - alpha) + fgc * alpha);
  const b = Math.round(bb * (1 - alpha) + fb * alpha);
  return (r << 16) | (g << 8) | b;
}

function drawIcon(n) {
  const bg = 0x2d5a47; // deep pine green
  const fg = 0xfbfaf6; // warm paper white
  const accent = 0xe8b79f; // subtle terracotta highlight
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n * 0.5;
  const cy = n * 0.5;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let color = bg;
      const dx = (x + 0.5 - cx) / n;
      const dy = (y + 0.5 - cy) / n;
      const r = Math.hypot(dx, dy);

      // Subtle concentric rings + pure sine wave across center.
      for (const ringR of [0.22, 0.34]) {
        const dRing = Math.abs(r - ringR);
        if (dRing < 0.02) {
          const a = Math.max(0, 1 - dRing / 0.02) * (ringR > 0.3 ? 0.38 : 0.65);
          color = blend(color, fg, a);
        }
      }

      // Sine wave glyph inside the circle
      if (Math.abs(dx) < 0.34) {
        const env = Math.cos((dx / 0.34) * (Math.PI / 2));
        const wy = Math.sin(dx * Math.PI * 6) * 0.14 * env;
        const dw = Math.abs(dy - wy);
        if (dw < 0.028) {
          const a = Math.max(0, Math.min(1, (0.028 - dw) / 0.012));
          color = blend(color, fg, a);
        }
      }

      // Center peak dot
      const dDot = Math.hypot(dx, dy);
      if (dDot < 0.042) {
        const a = Math.max(0, Math.min(1, (0.042 - dDot) / 0.012));
        color = blend(color, accent, a);
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  writeFileSync('icons/app-' + n + '.png', drawIcon(n));
}
