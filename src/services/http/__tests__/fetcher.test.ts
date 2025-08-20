import { it, expect, afterEach } from 'vitest';
import { getBoundFetch } from '../fetcher';

const g: any = globalThis as any;
const origWindow = g.window;
const origFetch = g.fetch;

afterEach(() => {
  g.window = origWindow;
  g.fetch = origFetch;
});

function makeFakeResponse() {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: () => 'application/json' },
    json: async () => ({ ok: true }),
    text: async () => JSON.stringify({ ok: true }),
  } as any;
}

it('binds window.fetch to window when available', async () => {
  const fakeWindow: any = {
    fetch() {
      if (this !== fakeWindow) throw new Error('Illegal invocation');
      return Promise.resolve(makeFakeResponse());
    },
  };
  g.window = fakeWindow;
  g.fetch = fakeWindow.fetch;

  const bound = getBoundFetch();
  const res = await bound('/ping');
  expect(res.ok).toBe(true);
});

it('binds globalThis.fetch when window is not available', async () => {
  const fakeGlobal: any = function (this: any) {
    if (this !== g) throw new Error('Illegal invocation');
    return Promise.resolve(makeFakeResponse());
  };
  g.window = undefined;
  g.fetch = fakeGlobal;

  const bound = getBoundFetch();
  const res = await bound('/ping');
  expect(res.ok).toBe(true);
});
