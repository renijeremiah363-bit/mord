import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { buildZipArchive, crc32 } from './zipBuilder.ts';

test('crc32 matches standard IEEE 802.3 test vector', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(crc32(bytes), 0xcbf43926);
});

test('buildZipArchive produces valid PKZIP archive readable by standard unzip/zipfile', () => {
  const archive = buildZipArchive([
    { path: 'index.html', content: '<!doctype html><html><body>EduFlow</body></html>' },
    { path: 'src/App.tsx', content: 'export default function App() { return "ok"; }\n' },
    { path: 'src/utf8-✓.txt', content: 'UGX 1,250,000 — Term 3' },
  ]);

  assert.equal(archive[0], 0x50); // P
  assert.equal(archive[1], 0x4b); // K
  assert.equal(archive[2], 0x03);
  assert.equal(archive[3], 0x04);

  const output = execFileSync(
    'python3',
    [
      '-c',
      `
import sys, io, zipfile, json
raw = sys.stdin.buffer.read()
zf = zipfile.ZipFile(io.BytesIO(raw))
assert zf.testzip() is None, "CRC check failed"
res = {name: zf.read(name).decode('utf-8') for name in zf.namelist()}
print(json.dumps(res))
`,
    ],
    { input: Buffer.from(archive) }
  ).toString('utf8');

  const parsed = JSON.parse(output);
  assert.equal(parsed['index.html'], '<!doctype html><html><body>EduFlow</body></html>');
  assert.equal(parsed['src/App.tsx'], 'export default function App() { return "ok"; }\n');
  assert.equal(parsed['src/utf8-✓.txt'], 'UGX 1,250,000 — Term 3');
});
