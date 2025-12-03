/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFetchJson } from '../useFetchJson';

describe('useFetchJson', () => {
  it('builds query params and calls bound fetch', async () => {
    const mockFetch = vi.fn(async (input: any) => ({ ok: true, input }));
    // @ts-ignore
    globalThis.fetch = mockFetch;
    const { result } = renderHook(() => useFetchJson());
    const res: any = await result.current('http://example.com/test', {
      a: 1,
      b: 'x',
    });
    expect(res.input).toBe('http://example.com/test?a=1&b=x');
    expect(mockFetch).toHaveBeenCalled();
  });
});
