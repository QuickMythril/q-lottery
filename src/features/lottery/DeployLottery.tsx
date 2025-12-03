// src/features/lottery/DeployLottery.tsx
import { useState, lazy, Suspense } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
} from '@mui/material';
import { readLotteryCodeBytesBase64 } from '../../lib/lottery/codeSource';
import { buildDataBytesBase64 } from '../../lib/lottery/dataBytesBridge';
import { createAtCompat } from '../../lib/lottery/apiBridge';
import getLotteryMeta from '../../lib/lottery/metaBridge';
import { buildDeployMetadata } from '../../lib/lottery/meta';
import { deployAT, hasQortalRequest } from '../../lib/qortal';

const MIN_WINDOW_MINUTES = 10;
const MAX_WINDOW_MINUTES = 43200;
const MIN_ENTRY_QORT = 0.01;
const MAX_ENTRY_QORT = 1000;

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
  const hubAvailable = hasQortalRequest();
  const [sleepMinutes, setSleepMinutes] = useState(60);
  const [minQort, setMinQort] = useState(0.1);
  const [creationBytes, setCreationBytes] = useState<string>('');
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState<'idle' | 'build' | 'deploy'>('idle');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<{
    name: string;
    minQort: number;
    windowMinutes: number;
  } | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const codeInfo = readLotteryCodeBytesBase64();
  const codeMissing = codeInfo.source === 'missing';

  const windowError = (() => {
    if (!Number.isFinite(sleepMinutes)) return 'Enter window minutes.';
    if (sleepMinutes < MIN_WINDOW_MINUTES)
      return `Minimum window is ${MIN_WINDOW_MINUTES} minutes.`;
    if (sleepMinutes > MAX_WINDOW_MINUTES)
      return `Maximum window is ${MAX_WINDOW_MINUTES} minutes (30 days).`;
    return '';
  })();
  const minError = (() => {
    if (!Number.isFinite(minQort)) return 'Enter a QORT amount.';
    if (minQort < MIN_ENTRY_QORT)
      return `Minimum entry is ${MIN_ENTRY_QORT} QORT.`;
    if (minQort > MAX_ENTRY_QORT)
      return `Maximum entry is ${MAX_ENTRY_QORT} QORT.`;
    return '';
  })();
  const hasValidationError = !!windowError || !!minError;

  async function onBuild() {
    setError('');
    setSuccess(null);
    if (!hubAvailable) {
      setError('Open inside Qortal Hub to build/deploy.');
      return;
    }
    setSuccessOpen(false);
    if (codeMissing) {
      setError('Lottery code bytes missing; rebuild assets before deploying.');
      return;
    }
    if (hasValidationError) {
      setError(windowError || minError);
      return;
    }
    setBusy('build');
    setFresh(false);
    try {
      const codeBytesBase64 = codeInfo.value;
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
    setSuccess(null);
    if (!hubAvailable) {
      setError('Open inside Qortal Hub to deploy.');
      return;
    }
    setSuccessOpen(false);
    if (codeMissing) {
      setError('Lottery code bytes missing; rebuild assets before deploying.');
      return;
    }
    if (hasValidationError) {
      setError(windowError || minError);
      return;
    }
    if (!creationBytes) {
      setError('Build first');
      return;
    }
    setBusy('deploy');
    try {
      const meta = await getLotteryMeta();
      const deployMeta = buildDeployMetadata(minQort, sleepMinutes);
      await deployAT({
        creationBytes,
        name: deployMeta.name,
        description: deployMeta.description,
        tags: deployMeta.tags.join(','),
        amount: meta.defaultFundingQort,
        assetId: meta.assetId,
        type: meta.type,
      });
      setSuccess({
        name: deployMeta.name,
        minQort,
        windowMinutes: sleepMinutes,
      });
      setSuccessOpen(true);
      setFresh(false);
      setCreationBytes('');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy('idle');
    }
  }

  const [showActive, setShowActive] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Box
      sx={{
        maxWidth: 960,
        mx: 'auto',
        p: { xs: 1.5, sm: 2 },
        display: 'grid',
        gap: 3,
      }}
    >
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          p: { xs: 1.5, sm: 2 },
          borderRadius: 2,
          boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        }}
      >
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Q‑Lottery — Create & Deploy
        </Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ mb: 2 }}
        >
          <TextField
            type="number"
            label="Entry window (minutes)"
            value={sleepMinutes}
            inputProps={{
              min: MIN_WINDOW_MINUTES,
              max: MAX_WINDOW_MINUTES,
              step: 1,
            }}
            error={!!windowError}
            helperText={
              windowError ||
              `Bounds: ${MIN_WINDOW_MINUTES}–${MAX_WINDOW_MINUTES} minutes`
            }
            onChange={(e) => {
              setSleepMinutes(parseInt(e.target.value || '0', 10));
              setFresh(false);
            }}
            size="small"
          />
          <TextField
            type="number"
            label="Minimum entry (QORT)"
            value={minQort}
            inputProps={{
              step: '0.00000001',
              min: MIN_ENTRY_QORT,
              max: MAX_ENTRY_QORT,
            }}
            error={!!minError}
            helperText={
              minError ||
              `Bounds: ${MIN_ENTRY_QORT}–${MAX_ENTRY_QORT} QORT (min entry)`
            }
            onChange={(e) => {
              setMinQort(parseFloat(e.target.value || '0'));
              setFresh(false);
            }}
            size="small"
          />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <Button
            onClick={onBuild}
            disabled={
              busy !== 'idle' ||
              hasValidationError ||
              codeMissing ||
              !hubAvailable
            }
            variant="contained"
          >
            {busy === 'build' ? 'Building…' : 'Build'}
          </Button>
          <Button
            onClick={onDeploy}
            disabled={
              !fresh ||
              busy !== 'idle' ||
              hasValidationError ||
              codeMissing ||
              !creationBytes ||
              !hubAvailable
            }
            color="success"
            variant="contained"
          >
            {busy === 'deploy' ? 'Deploying…' : 'Deploy'}
          </Button>
          {fresh && (
            <Typography variant="caption" color="success.main">
              ready to deploy
            </Typography>
          )}
        </Stack>

        {!hubAvailable && (
          <Alert severity="warning" sx={{ my: 1 }}>
            Open inside Qortal Hub to deploy lotteries. Build/Deploy are disabled outside Hub.
          </Alert>
        )}
        {codeMissing && (
          <Alert severity="error" sx={{ my: 1 }}>
            Lottery code bytes are missing or invalid. Rebuild assets before
            building or deploying.
          </Alert>
        )}
        {success && (
          <Alert
            severity="success"
            sx={{ my: 1, display: 'flex', alignItems: 'center', gap: 1 }}
            action={
              <Button
                size="small"
                onClick={() => {
                  const text = [
                    success.name,
                    `Min: ${success.minQort} QORT`,
                    `Window: ${success.windowMinutes} minutes`,
                  ].join(' | ');
                  if (navigator?.clipboard?.writeText) {
                    navigator.clipboard.writeText(text).catch(() => {});
                  }
                }}
              >
                Copy details
              </Button>
            }
          >
            Deployment sent for <strong style={{ marginLeft: 4 }}>{success.name}</strong>. It
            should appear in Active shortly.
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ my: 1 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mt: 1 }}>
          <Typography variant="subtitle2" sx={{ cursor: 'default', mb: 1 }}>
            creationBytes
          </Typography>
          <TextField
            value={creationBytes}
            multiline
            minRows={6}
            InputProps={{ readOnly: true }}
            fullWidth
          />
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 3 }}>
        <Box
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            p: 2,
            borderRadius: 2,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 1 }}
          >
            <Typography fontWeight={600}>Active</Typography>
            <Button size="small" onClick={() => setShowActive((v) => !v)}>
              {showActive ? 'Collapse' : 'Expand'}
            </Button>
          </Stack>
          <Box sx={{ display: showActive ? 'block' : 'none' }}>
            <Suspense
              fallback={
                <Typography variant="body2">loading active…</Typography>
              }
            >
              <ActiveList />
            </Suspense>
          </Box>
        </Box>

        <Box
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            p: 2,
            borderRadius: 2,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 1 }}
          >
            <Typography fontWeight={600}>History</Typography>
            <Button size="small" onClick={() => setShowHistory((v) => !v)}>
              {showHistory ? 'Collapse' : 'Expand'}
            </Button>
          </Stack>
          {showHistory ? (
            <Suspense
              fallback={
                <Typography variant="body2">loading history…</Typography>
              }
            >
              <HistoryList />
            </Suspense>
          ) : null}
        </Box>
      </Box>

      <Dialog open={successOpen} onClose={() => setSuccessOpen(false)}>
        <DialogTitle>Deployment sent</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gap: 1.5, minWidth: 280 }}>
            <div>
              <strong>Name:</strong> {success?.name}
            </div>
            <div>
              <strong>Minimum entry:</strong> {success?.minQort} QORT
            </div>
            <div>
              <strong>Entry window:</strong> {success?.windowMinutes} minutes
            </div>
            <Divider />
            <Typography variant="body2" color="text.secondary">
              The lottery should appear in Active within a few blocks. You can
              copy these details to share with others.
            </Typography>
            <TextField
              label="Share text"
              value={
                success
                  ? `${success.name} — min ${success.minQort} QORT, window ${success.windowMinutes} minutes`
                  : ''
              }
              multiline
              minRows={2}
              InputProps={{ readOnly: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              const text = success
                ? `${success.name} — min ${success.minQort} QORT, window ${success.windowMinutes} minutes`
                : '';
              if (navigator?.clipboard?.writeText && text) {
                navigator.clipboard.writeText(text).catch(() => {});
              }
            }}
          >
            Copy details
          </Button>
          <Button
            onClick={() => {
              if (!success) return;
              const text = `${success.name} — min ${success.minQort} QORT, window ${success.windowMinutes} minutes`;
              if (navigator?.clipboard?.writeText) {
                navigator.clipboard.writeText(text).catch(() => {});
              }
            }}
          >
            Copy share text
          </Button>
          <Button onClick={() => setSuccessOpen(false)} autoFocus>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
