import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { serveVideo } from '../server.mjs';

test('MP4 playback supports metadata, the Safari probe, seeks and unsatisfiable ranges', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dikhao-video-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'movie.mp4');
  await writeFile(file, '0123456789');

  async function request(range, method = 'GET') {
    const res = new PassThrough();
    let status, headers, body = '';
    res.writeHead = (code, fields) => { status = code; headers = fields; };
    res.on('data', chunk => { body += chunk; });
    await serveVideo({ method, headers: { range } }, res, file);
    assert.equal(headers['Content-Type'], 'video/mp4');
    assert.equal(headers['Accept-Ranges'], 'bytes');
    return [status, headers['Content-Length'], headers['Content-Range'], body];
  }

  assert.deepEqual(await request(undefined, 'HEAD'), [200, 10, undefined, '']);
  assert.deepEqual(await request(), [200, 10, undefined, '0123456789']);
  assert.deepEqual(await request('bytes=0-1'), [206, 2, 'bytes 0-1/10', '01']);
  assert.deepEqual(await request('bytes=7-'), [206, 3, 'bytes 7-9/10', '789']);
  assert.deepEqual(await request('bytes=-2'), [206, 2, 'bytes 8-9/10', '89']);
  assert.deepEqual(await request('bytes=9-99'), [206, 1, 'bytes 9-9/10', '9']);
  for (const range of ['bytes=10-', 'bytes=4-1', 'bytes=-0', 'bytes=-', 'bytes=0-1,5-7']) {
    assert.deepEqual(await request(range), [416, 0, 'bytes */10', '']);
  }
});
