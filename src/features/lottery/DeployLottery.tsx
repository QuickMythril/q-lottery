// src/features/lottery/DeployLottery.tsx
import { useState, lazy, Suspense } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { readLotteryCodeBytesBase64 } from '../../lib/lottery/codeSource';
import { buildDataBytesBase64 } from '../../lib/lottery/dataBytesBridge';
import { createAtCompat } from '../../lib/lottery/apiBridge';
import getLotteryMeta from '../../lib/lottery/metaBridge';
import { buildDeployMetadata } from '../../lib/lottery/meta';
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
      setFresh(false);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy('idle');
    }
  }

  const [showActive, setShowActive] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto', p: 2, display: 'grid', gap: 3 }}>
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          p: 2,
          borderRadius: 2,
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
            inputProps={{ min: 1 }}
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
            inputProps={{ step: '0.00000001' }}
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
            disabled={busy !== 'idle'}
            variant="contained"
          >
            {busy === 'build' ? 'Building…' : 'Build'}
          </Button>
          <Button
            onClick={onDeploy}
            disabled={!fresh || busy !== 'idle'}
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
    </Box>
  );
}
