// src/features/discover/HistoryList.tsx
import { useState } from 'react';
import { formatMinEntryQort, formatEndsLong, formatStatus } from './presenters';
import { formatQortList, formatQortFull } from '../../lib/format/amount';
import {
  Alert,
  Button,
  Chip,
  Skeleton,
  Tooltip,
  CircularProgress,
  Stack,
} from '@mui/material';
import LotteryCard, { LotteryCardHeader } from '../../components/LotteryCard';
import AccountIdentity from '../../components/AccountIdentity';
import LotteryEntriesExpander from './LotteryEntriesExpander';
import { useHistoryLotteries } from './hooks/useHistoryLotteries';

export function HistoryList() {
  const [showFailed, setShowFailed] = useState(false);
  const {
    items,
    names,
    ensureMany,
    loading,
    loadingMore,
    hasMore,
    error,
    refresh: load,
    loadMore,
  } = useHistoryLotteries();

  const visible = items.filter((it) => (showFailed ? true : !it.failed));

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
        <span>Historical: {items.length}</span>
        <span>Failed: {items.filter((x) => x.failed).length}</span>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={showFailed}
            onChange={(e) => setShowFailed(e.currentTarget.checked)}
          />
          Show Failed
        </label>
        {loading && <span>Loading…</span>}
        {loadingMore && <span>Loading more…</span>}
      </div>
      {error && <Alert severity="error">{String(error)}</Alert>}
      {loading && items.length === 0 && !error && (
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
      {!loading && !error && visible.length === 0 && (
        <Alert severity="info">No historical lotteries.</Alert>
      )}
      {visible.map((it) => {
        const status = formatStatus(it.status, it.failed);
        const creatorName = it.creatorAddress ? names[it.creatorAddress] : undefined;
        const winnerName = it.winnerAddress ? names[it.winnerAddress] : undefined;
        const missing: string[] = [];
        if (!it.creatorAddress) missing.push('creator');
        if (typeof it.entries !== 'number') missing.push('entries');
        if (typeof it.payoutQort !== 'number') missing.push('payout');
        if (!it.tags || it.tags.length === 0) missing.push('tags');
        const hasGaps = missing.length > 0;
        return (
          <LotteryCard key={it.atAddress}>
            <LotteryCardHeader
              title={
                <>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <span
                      style={{ fontWeight: 600, textTransform: 'capitalize' }}
                    >
                      {it.name || it.atAddress}
                    </span>
                    {hasGaps && (
                      <Tooltip
                        title={`Some details are still loading: ${missing.join(', ')}`}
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
            />
            {it.description && (
              <div style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>
                {it.description}
              </div>
            )}
            <div>
              Address:{' '}
              <Tooltip title={it.atAddress}>
                <span>{it.atAddress}</span>
              </Tooltip>
            </div>
            <div>Created: {formatEndsLong(it.startedAt)}</div>
            <div>
              Creator:{' '}
              <AccountIdentity
                address={it.creatorAddress}
                name={creatorName}
              />
            </div>
            <div>
              Minimum Entry:{' '}
              {typeof it.minQort === 'number' && it.minQort > 0
                ? formatMinEntryQort(it.minQort)
                : '—'}{' '}
              QORT
            </div>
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
              Winner:{' '}
              <AccountIdentity address={it.winnerAddress} name={winnerName} />
            </div>
            <div title={formatQortFull(it.payoutQort)}>
              Payout: {formatQortList(it.payoutQort)} QORT
            </div>
            <div>Ended: {formatEndsLong(it.endsAt)}</div>
            <div>
              Status:{' '}
              <Chip
                size="small"
                label={status}
                color={
                  status === 'Active'
                    ? 'success'
                    : status === 'Open'
                      ? 'info'
                      : status === 'Failed'
                        ? 'error'
                        : 'default'
                }
                variant={status === 'Ended' ? 'outlined' : 'filled'}
              />
            </div>
            {it.tags && it.tags.length > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Tags: {it.tags.join(', ')}
              </div>
            )}
          </LotteryCard>
        );
      })}
      {hasMore && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button
            variant="outlined"
            size="small"
            onClick={loadMore}
            disabled={loadingMore}
            startIcon={
              loadingMore ? <CircularProgress size={14} thickness={6} /> : null
            }
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </Button>
        </div>
      )}
    </div>
  );
}
