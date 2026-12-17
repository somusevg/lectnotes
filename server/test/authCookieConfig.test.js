import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { sessionCookieOptions } from '../src/middleware/auth.js';

test('development session cookie remains local-friendly', () => {
  assert.equal(sessionCookieOptions.httpOnly, true);
  assert.equal(sessionCookieOptions.secure, false);
  assert.equal(sessionCookieOptions.sameSite, 'lax');
});

test('production session cookie supports secure Vercel-to-Render requests', () => {
  const moduleUrl = new URL('../src/middleware/auth.js', import.meta.url).href;
  const script = `import(${JSON.stringify(moduleUrl)}).then(({ sessionCookieOptions }) => process.stdout.write(JSON.stringify(sessionCookieOptions)))`;
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production' },
  });

  assert.equal(result.status, 0, result.stderr);
  const options = JSON.parse(result.stdout);
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, 'none');
});
