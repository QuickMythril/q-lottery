/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import DeployLottery from '../DeployLottery';

const codeSourceMock = { value: 'AAA=', source: 'fallback' as 'fallback' | 'missing' };

vi.mock('../../../lib/lottery/codeSource', () => ({
  readLotteryCodeBytesBase64: () => codeSourceMock,
}));

vi.mock('../../../lib/lottery/dataBytesBridge', () => ({
  buildDataBytesBase64: vi.fn().mockResolvedValue('DATA'),
}));

vi.mock('../../../lib/lottery/apiBridge', () => ({
  createAtCompat: vi.fn().mockResolvedValue({ creationBytes: 'CREATION' }),
}));

vi.mock('../../../lib/lottery/metaBridge', () => ({
  __esModule: true,
  default: vi.fn().mockResolvedValue({
    type: 'lottery',
    defaultFundingQort: 0.2,
    assetId: 0,
  }),
  getLotteryMeta: vi.fn().mockResolvedValue({
    type: 'lottery',
    defaultFundingQort: 0.2,
    assetId: 0,
  }),
}));

vi.mock('../../../lib/qortal', () => ({
  deployAT: vi.fn().mockResolvedValue({ atAddress: 'AT_DEPLOYED' }),
  hasQortalRequest: () => true,
}));

describe('DeployLottery', () => {
  it('builds and deploys when buttons clicked', async () => {
    render(<DeployLottery />);
    expect(screen.getByRole('button', { name: /Build/i })).toBeInTheDocument();

    act(() => {
      screen.getByRole('button', { name: /Build/i }).click();
    });
    await waitFor(() =>
      expect(screen.getByDisplayValue('CREATION')).toBeInTheDocument()
    );

    const deployBtn = screen.getAllByRole('button', { name: /^Deploy$/i })[0];
    act(() => {
      deployBtn.click();
    });
    await waitFor(() =>
      expect(screen.queryByText(/Deploying/i)).not.toBeInTheDocument()
    );
    expect(
      await screen.findByText(/Deployment sent for/i)
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /Copy details/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /Copy share text/i })
    ).toBeInTheDocument();
  });

  it('disables build/deploy when bounds are invalid', async () => {
    render(<DeployLottery />);
    const windowInput = screen.getByLabelText(/Entry window/i);
    const minInput = screen.getByLabelText(/Minimum entry/i);
    fireEvent.change(windowInput, { target: { value: '5' } });
    fireEvent.change(minInput, { target: { value: '0' } });
    expect(screen.getByText(/Minimum window is 10 minutes/i)).toBeInTheDocument();
    expect(screen.getByText(/Minimum entry is 0.01 QORT/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Build/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Deploy$/i })).toBeDisabled();
  });

  it('blocks build/deploy when code bytes are missing', async () => {
    codeSourceMock.source = 'missing';
    render(<DeployLottery />);
    expect(
      screen.getByText(/code bytes are missing or invalid/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Build/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Deploy$/i })).toBeDisabled();
    codeSourceMock.source = 'fallback';
  });
});
