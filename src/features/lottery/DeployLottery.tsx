// src/features/lottery/DeployLottery.tsx
import { useState, lazy, Suspense } from 'react';
import { readLotteryCodeBytesBase64 } from '../../lib/lottery/codeSource';
import { buildDataBytesBase64 } from '../../lib/lottery/dataBytesBridge';
import { createAtCompat } from '../../lib/lottery/apiBridge';
import getLotteryMeta from '../../lib/lottery/metaBridge';
import { deployAT } from '../../lib/qortal';

// Lazy-load lists; works with either named or default exports
type ActiveListProps = { onLoaded?: () => void };
const ActiveList = lazy<React.ComponentType<ActiveListProps>>(() =>
  import('../discover/ActiveList').then((m) => ({
    default: ((m as any).ActiveList ||
      (m as any).default) as React.ComponentType<ActiveListProps>,
  }))
);
const HistoryList = lazy(() =>
  import('../discover/HistoryList').then((m) => ({
    default: (m as any).HistoryList || (m as any).default,
  }))
);

export default function DeployLottery() {
  const [sleepMinutes, setSleepMinutes] = useState(60);
  const [minQort, setMinQort] = useState(0.1);
  const [creationBytes, setCreationBytes] = useState<string>('');
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState<'idle' | 'build' | 'deploy'>('idle');
  const [error, setError] = useState<string>('');

  async function onBuild() {
    setError('');
    setBusy('build');
    setFresh(false);
    try {
      const { value: codeBytesBase64 } = readLotteryCodeBytesBase64();
      const dataBytesBase64 = await buildDataBytesBase64(sleepMinutes, minQort);
      const { creationBytes: built } = await createAtCompat({
        ciyamAtVersion: 2,
        codeBytesBase64,
        dataBytesBase64,
        numCallStackPages: 0,
        numUserStackPages: 0,
        minActivationAmount: 0,
      });
      setCreationBytes(built);
      setFresh(true);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy('idle');
    }
  }

  async function onDeploy() {
    setError('');
    if (!creationBytes) {
      setError('Build first');
      return;
    }
    setBusy('deploy');
    try {
      const meta = await getLotteryMeta();
      await deployAT({
        creationBytes,
        name: `qortal lottery – ${Math.round(sleepMinutes / 60)}h`,
        description: `send exactly ${minQort} qort to enter during the window. multiple payments don’t increase odds.`,
        tags: `lottery, ${minQort}`,
        amount: meta.defaultFundingQort,
        assetId: meta.assetId,
        type: meta.type,
      });
      setFresh(false);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy('idle');
    }
  }

  const [activeLoaded, setActiveLoaded] = useState(false);
  const [showActive, setShowActive] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-6">
      <div className="rounded-xl border p-4 space-y-3 shadow-sm">
        <h2 className="text-xl font-semibold">
          Q‑Lottery — Create &amp; Deploy
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col">
            <span className="text-sm">Entry window (minutes)</span>
            <input
              type="number"
              value={sleepMinutes}
              min={1}
              onChange={(e) => {
                setSleepMinutes(parseInt(e.target.value || '0', 10));
                setFresh(false);
              }}
              className="border rounded p-2"
            />
          </label>
          <label className="flex flex-col">
            <span className="text-sm">Minimum entry (QORT)</span>
            <input
              type="number"
              step="0.00000001"
              value={minQort}
              onChange={(e) => {
                setMinQort(parseFloat(e.target.value || '0'));
                setFresh(false);
              }}
              className="border rounded p-2"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onBuild}
            disabled={busy !== 'idle'}
            className="px-3 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            {busy === 'build' ? 'Building…' : 'Build'}
          </button>
          <button
            onClick={onDeploy}
            disabled={!fresh || busy !== 'idle'}
            className="px-3 py-2 rounded bg-green-600 text-white disabled:opacity-50"
          >
            {busy === 'deploy' ? 'Deploying…' : 'Deploy'}
          </button>
          {fresh && (
            <span className="text-xs text-green-700">ready to deploy</span>
          )}
        </div>

        {error && <div className="text-red-600 text-sm">{error}</div>}

        <details className="mt-2">
          <summary className="cursor-pointer">creationBytes</summary>
          <textarea
            readOnly
            value={creationBytes}
            className="w-full h-40 border rounded p-2 font-mono"
          />
        </details>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="rounded-xl border p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-medium mb-2">Active</h3>
            <button
              className="text-sm text-blue-600"
              onClick={() => setShowActive((v) => !v)}
            >
              {showActive ? 'Collapse' : 'Expand'}
            </button>
          </div>
          {showActive && (
            <Suspense
              fallback={
                <div className="text-sm text-gray-500">loading active…</div>
              }
            >
              <ActiveList onLoaded={() => setActiveLoaded(true)} />
            </Suspense>
          )}
        </div>

        <div className="rounded-xl border p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-medium mb-2">History</h3>
            <button
              className="text-sm text-blue-600 disabled:text-gray-400"
              onClick={() => setShowHistory((v) => !v)}
              disabled={!activeLoaded}
              title={!activeLoaded ? 'Wait for Active to load' : ''}
            >
              {showHistory ? 'Collapse' : 'Expand'}
            </button>
          </div>
          {showHistory ? (
            activeLoaded ? (
              <Suspense
                fallback={
                  <div className="text-sm text-gray-500">loading history…</div>
                }
              >
                <HistoryList />
              </Suspense>
            ) : (
              <div className="text-sm text-gray-500">
                Loading will start after Active loads…
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
