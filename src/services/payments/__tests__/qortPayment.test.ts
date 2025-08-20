import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sendQortExactAmount } from '../qortPayment';

// @ts-ignore: define global for test
declare const global: any;

describe('sendQortExactAmount (SEND_COIN)', () => {
  beforeEach(() => {
    // @ts-ignore
    global.qortalRequest = vi.fn(async (payload) => ({ ok: true, payload }));
  });
  it('calls qortalRequest with correct payload', async () => {
    const res = await sendQortExactAmount({ to: 'AT123', amountQort: 2.5 });
    expect(global.qortalRequest).toHaveBeenCalledTimes(1);
    const call = (global.qortalRequest as any).mock.calls[0][0];
    expect(call.action).toBe('SEND_COIN');
    expect(call.coin).toBe('QORT');
    expect(call.destinationAddress).toBe('AT123');
    expect(call.amount).toBe(2.5);
    expect(res.ok).toBe(true);
  });
  it('passes memo when provided', async () => {
    await sendQortExactAmount({
      to: 'ATXYZ',
      amountQort: 1.23456789,
      memo: 'entry',
    });
    const call = (global.qortalRequest as any).mock.calls.pop()[0];
    expect(call.memo).toBe('entry');
  });
});
