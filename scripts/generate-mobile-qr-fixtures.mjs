// Independent encoder: mobile's zxing2 reader must decode Web qrcode output.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const qr = require('qrcode');
const directory = new URL('../apps/mobile/test/fixtures/qr/', import.meta.url);
const token = 'A'.repeat(43); // Public, non-issued test credential.
const cases = {
  valid: `swaybound://play/session?token=${token}`,
  external: 'https://example.invalid/unrelated',
  duplicate: `swaybound://play/session?token=${token}&token=${token}`,
  pin: '123456',
};
await mkdir(directory, { recursive: true });
for (const [name, payload] of Object.entries(cases)) {
  await writeFile(new URL(`${name}.png`, directory),
    await qr.toBuffer(payload, { type: 'png', errorCorrectionLevel: 'M', margin: 4, scale: 5 }));
}
await writeFile(new URL('manifest.json', directory), `${JSON.stringify({
  generator: 'qrcode@1.5.4', cases,
  note: 'Public fixtures only; no issued PIN, token, image capture or personal data.',
}, null, 2)}\n`);
