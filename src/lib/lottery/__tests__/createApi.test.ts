import { describe, it, expect, vi } from 'vitest';
import { createCreationBytes } from '../api';

describe('createCreationBytes', () => {
  it('accepts text/plain response', async () => {
    const mock = vi.spyOn(globalThis, 'fetch' as any).mockResolvedValue({
      ok: true,
      headers: new Map([['content-type', 'text/plain']]),
      text: async () => 'ABCD1234',
    } as any);
    const res = await createCreationBytes({
      ciyamAtVersion: 2,
      codeBytesBase64: 'Zm9v',
      dataBytesBase64: 'YmFy',
      numCallStackPages: 0,
      numUserStackPages: 0,
      minActivationAmount: 0,
    });
    expect(res).toBe('ABCD1234');
    mock.mockRestore();
  });

  it('accepts JSON response', async () => {
    const mock = vi.spyOn(globalThis, 'fetch' as any).mockResolvedValue({
      ok: true,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => ({ creationBytes: 'XYZ987' }),
      text: async () => '',
    } as any);
    const res = await createCreationBytes({
      ciyamAtVersion: 2,
      codeBytesBase64: 'Zm9v',
      dataBytesBase64: 'YmFy',
      numCallStackPages: 0,
      numUserStackPages: 0,
      minActivationAmount: 0,
    });
    expect(res).toBe('XYZ987');
    mock.mockRestore();
  });
});
