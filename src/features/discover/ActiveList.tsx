// src/features/discover/ActiveList.tsx
import { useCallback, useEffect, useState } from 'react';
import { formatMinEntryQort, formatEndsLong, formatStatus } from './presenters';
import { formatQortList, formatQortFull } from '../../lib/format/amount';
import { createCoreSearch } from '../../services/chain/coreSearch';
import { canEnterLottery } from '../../services/lottery/enter';
import { getUserAccount, hasQortalRequest } from '../../lib/qortal';
import { enterLottery } from '../../services/lottery/enter';
import { toast } from '../../components/toastBus';
import {
  Alert,
  Button,
  Chip,
  Skeleton,
  Tooltip,
  CircularProgress,
  Stack,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import LotteryCard, { LotteryCardHeader } from '../../components/LotteryCard';
import AccountIdentity from '../../components/AccountIdentity';
import { useActiveLotteries } from './hooks/useActiveLotteries';
import { useFetchJson } from './hooks/useFetchJson';
import LotteryEntriesExpander from './LotteryEntriesExpander';

export function ActiveList() {
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('sm'));
  const hubAvailable = hasQortalRequest();
  const [userAddr, setUserAddr] = useState<string | undefined>(undefined);
  const [enterBusy, setEnterBusy] = useState<Record<string, boolean>>({});
  const [enterErr, setEnterErr] = useState<Record<string, string | undefined>>(
    {}
  );
  const fetchJson = useFetchJson();

  const {
    items,
    setItems,
    names,
    ensureMany,
    loading,
    error,
    loadingItem,
    refresh: load,
  } = useActiveLotteries({ userAddress: userAddr });

  // Resolve the current user once (optional)
  useEffect(() => {
    (async () => {
      try {
        const user = await getUserAccount();
        if (user?.address) setUserAddr(user.address);
      } catch {}
    })();
  }, []);

  const onEnter = useCallback(
    async (it: any) => {
      if (!it?.atAddress) return;
      const amt = typeof it.minQort === 'number' ? it.minQort : undefined;
      if (!amt || amt <= 0) {
        setEnterErr((prev) => ({
          ...prev,
          [it.atAddress]: 'Unknown entry amount',
        }));
        return;
      }
      // Pre-flight: check has not already entered using live payments
      try {
        const jsonFetcher = async (path: string, params?: any) => {
          const res = await fetchJson(path, params);
          return (res as any).json();
        };
        const core = createCoreSearch(jsonFetcher);
        const cutoff = it.endsAt ?? Number.MAX_SAFE_INTEGER;
        if (!userAddr) {
          setEnterErr((prev) => ({
            ...prev,
            [it.atAddress]: 'Please authenticate in Qortal Hub',
          }));
          return;
        }
        const check = await canEnterLottery({
          userAddress: userAddr,
          atAddress: it.atAddress,
          minQort: amt,
          cutoffTimestampMs: cutoff,
          listIncomingPayments: (addr) => core.listIncomingPayments(addr, { limit: 0 }),
        });
        if (!check.ok) {
          setEnterErr((prev) => ({
            ...prev,
            [it.atAddress]: check.reason || 'Cannot enter',
          }));
          return;
        }
      } catch (e: any) {
        // Non-fatal: allow user to attempt entry, but inform
        setEnterErr((prev) => ({
          ...prev,
          [it.atAddress]: e?.message || String(e),
        }));
      }
      setEnterErr((prev) => ({ ...prev, [it.atAddress]: undefined }));
      setEnterBusy((prev) => ({ ...prev, [it.atAddress]: true }));
      try {
        await enterLottery({
          atAddress: it.atAddress,
          minQort: amt,
          memo: 'Q-Lottery entry',
        });
        // Optimistically mark as entered
        setItems((prev) =>
          prev.map((p) =>
            p.atAddress === it.atAddress ? { ...p, userEntered: true } : p
          )
        );
        toast("Entry sent. You're in.", 'success');
      } catch (e: any) {
        const msg = e?.message || String(e);
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: msg }));
        toast(msg, 'error');
      } finally {
        setEnterBusy((prev) => ({ ...prev, [it.atAddress]: false }));
      }
    },
    [fetchJson, setItems, userAddr]
  );

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button
          variant="outlined"
          size="small"
          onClick={load}
          disabled={loading}
        >
          Refresh
        </Button>
        <span>Active: {items.length}</span>
        {loading && <span aria-label="Loading active">Loading…</span>}
      </div>
      {!hubAvailable && (
        <Alert severity="warning" variant="outlined">
          Open inside Qortal Hub to authenticate and enter lotteries.
        </Alert>
      )}
      {!userAddr && hubAvailable && (
        <Alert severity="info" variant="outlined">
          Authenticate in Qortal Hub to enter lotteries.
        </Alert>
      )}
      {error && <Alert severity="error">{String(error)}</Alert>}
      {loading && !error && (
        <>
          {Array.from({ length: 4 }).map((_, i) => (
            <LotteryCard key={i}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Skeleton variant="text" width="40%" height={22} />
                <Skeleton variant="rounded" width={80} height={28} />
              </div>
              <Skeleton variant="text" width="80%" height={18} />
              <Skeleton variant="text" width="60%" height={16} />
            </LotteryCard>
          ))}
        </>
      )}
      {!loading && !error && items.length === 0 && (
        <Alert severity="info">No active lotteries.</Alert>
      )}
      {items.map((it) => {
        const busy = !!enterBusy[it.atAddress];
        const now = Date.now();
        const windowClosed =
          it.status === 'ended' ||
          (typeof it.endsAt === 'number' && it.endsAt < now);
        const unauth = !userAddr;
        const minUnknown = !(typeof it.minQort === 'number' && it.minQort > 0);
        const canEnter =
          !busy && !it.userEntered && !windowClosed && !minUnknown && !unauth;
        const creatorName = it.creatorAddress ? names[it.creatorAddress] : undefined;
        const winnerName = it.winnerAddress ? names[it.winnerAddress] : undefined;
        const missing: string[] = [];
        if (typeof it.entries !== 'number') missing.push('entries');
        if (typeof it.potQort !== 'number') missing.push('pot');
        if (!it.tags || it.tags.length === 0) missing.push('tags');
        const isLoading =
          !!loadingItem[it.atAddress] || typeof it.endsAt !== 'number';
        const hasGaps = missing.length > 0;
        const tooltipReason = it.userEntered
          ? 'Already entered'
          : windowClosed
            ? 'Window closed'
            : minUnknown
              ? 'Unknown entry amount'
              : unauth
                ? 'Please authenticate in Qortal Hub'
                : busy
                  ? 'Sending…'
                  : 'Send exact amount to enter';
        return (
          <LotteryCard key={it.atAddress}>
            <LotteryCardHeader
              title={
                <>
                <Stack direction="row" spacing={1} alignItems="center">
                  <div style={{ fontWeight: 600 }}>
                    {it.name || it.atAddress}
                  </div>
                  {(isLoading || hasGaps) && (
                    <Tooltip
                      title={
                        hasGaps
                          ? `Some details are missing: ${missing.join(', ')}`
                          : 'Some details are still loading'
                      }
                    >
                      <CircularProgress
                        size={14}
                        thickness={6}
                        sx={{ color: '#64748b' }}
                      />
                    </Tooltip>
                  )}
                  {hasGaps && (
                    <Chip
                      size="small"
                      color="warning"
                      variant="outlined"
                      label="Data incomplete"
                    />
                  )}
                </Stack>
              </>
            }
              actions={
                <>
                  {it.userEntered && (
                    <Chip size="small" color="success" label={"You're in"} />
                  )}
                  <Tooltip title={tooltipReason} disableInteractive>
                    <span>
                      <Button
                        onClick={() => onEnter(it)}
                        disabled={!canEnter}
                        variant="contained"
                        color="success"
                        size={isMobile ? 'medium' : 'small'}
                        fullWidth={isMobile}
                      >
                        {busy ? 'Sending…' : 'Enter'}
                      </Button>
                    </span>
                  </Tooltip>
                </>
              }
            />
            {it.description && (
              <div style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>
                {it.description}
              </div>
            )}
            <div>
              Address{' '}
              <Tooltip title={it.atAddress}>
                <span>{it.atAddress}</span>
              </Tooltip>
            </div>
            <div>Created: {formatEndsLong(it.startedAt)}</div>
            <div>
              Creator: <AccountIdentity address={it.creatorAddress} name={creatorName} />
            </div>
            <div>
              Minimum Entry{' '}
              {typeof it.minQort === 'number' && it.minQort > 0
                ? formatMinEntryQort(it.minQort)
                : '—'}{' '}
              QORT
            </div>
            {enterErr[it.atAddress] && (
              <div style={{ color: 'crimson', fontSize: 12, marginTop: 4 }}>
                {enterErr[it.atAddress]}
              </div>
            )}
            <div>
              <LotteryEntriesExpander
                atAddress={it.atAddress}
                entryCount={it.entries}
                minQort={it.minQort}
                startedAt={it.startedAt}
                endsAt={it.endsAt}
                names={names}
                ensureMany={ensureMany}
              />
            </div>
            <div>
              Winner: <AccountIdentity address={it.winnerAddress} name={winnerName} />
            </div>
            <div title={formatQortFull(it.potQort)}>
              Pot {formatQortList(it.potQort)} QORT
            </div>
            <div>Ends {formatEndsLong(it.endsAt)}</div>
            <div>
              Status{' '}
              <Chip
                size="small"
                label={formatStatus(it.status)}
                color={
                  formatStatus(it.status) === 'Active'
                    ? 'success'
                    : formatStatus(it.status) === 'Open'
                      ? 'info'
                      : formatStatus(it.status) === 'Failed'
                        ? 'error'
                        : 'default'
                }
                variant={
                  formatStatus(it.status) === 'Ended' ? 'outlined' : 'filled'
                }
              />
            </div>
            {it.tags && it.tags.length > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Tags {it.tags.join(', ')}
              </div>
            )}
          </LotteryCard>
        );
      })}
    </div>
  );
}
