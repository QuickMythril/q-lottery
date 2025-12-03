import { describe, expect, it, vi } from 'vitest';

describe('dataBytesBridge', () => {
  it('falls back to inline builder', async () => {
    const { buildDataBytesBase64Inline } = await import('../dataBytesBridge');
    const out = buildDataBytesBase64Inline(60, 1.23);
    expect(out).toBeTypeOf('string');
    expect(out.length).toBeGreaterThan(0);
  });

  it('uses module-provided builder when present', async () => {
    vi.doMock('../dataBytes', () => ({
      buildDataBytesBase64: vi.fn().mockReturnValue('MOCKED'),
    }));
    const { buildDataBytesBase64 } = await import('../dataBytesBridge');
    const out = await buildDataBytesBase64(1, 1);
    expect(out).toBe('MOCKED');
    vi.doUnmock('../dataBytes');
  });
});
