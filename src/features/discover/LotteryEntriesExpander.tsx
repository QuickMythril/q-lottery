import { useCallback, useMemo, useState } from 'react';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import {
  Alert,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
} from '@mui/material';
import { createCoreSearch } from '../../services/chain/coreSearch';
import { formatQortFull, formatQortList } from '../../lib/format/amount';
import { formatAbsolute, formatRelative } from '../../lib/format/time';
import AccountIdentity from '../../components/AccountIdentity';
import { useFetchJson } from './hooks/useFetchJson';

type EntryRow = {
  sender: string;
  timestamp: number;
  amountQort: number;
};

type EntriesState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'loaded'; items: EntryRow[] };

export function LotteryEntriesExpander(props: {
  atAddress: string;
  entryCount?: number;
  minQort?: number;
  startedAt?: number;
  endsAt?: number;
  names: Record<string, string>;
  ensureMany?: (addresses: Array<string | undefined>) => Promise<void>;
}) {
  const { atAddress, entryCount, minQort, startedAt, endsAt, names, ensureMany } = props;
  const fetchJsonRaw = useFetchJson();

  const jsonFetcher = useMemo(() => {
    return async (path: string, params?: Record<string, any>) => {
      const res: any = await fetchJsonRaw(path, params);
      try {
        return await res.json();
      } catch {
        const text = await res.text();
        return JSON.parse(text);
      }
    };
  }, [fetchJsonRaw]);

  const core = useMemo(() => createCoreSearch(jsonFetcher), [jsonFetcher]);

  const [expanded, setExpanded] = useState(false);
  const [state, setState] = useState<EntriesState>({ status: 'idle' });

  const displayCount =
    state.status === 'loaded'
      ? state.items.length
      : typeof entryCount === 'number' && Number.isFinite(entryCount)
        ? entryCount
        : undefined;

  const load = useCallback(async () => {
    if (!atAddress) return;
    if (state.status === 'loading' || state.status === 'loaded') return;
    setState({ status: 'loading' });
    try {
      const incoming = await core.listIncomingPayments(atAddress, { limit: 0 });
      const startMs =
        typeof startedAt === 'number' && Number.isFinite(startedAt)
          ? startedAt
          : undefined;
      const endMs =
        typeof endsAt === 'number' && Number.isFinite(endsAt) ? endsAt : undefined;

      const rows: EntryRow[] = incoming
        .map((tx) => ({
          sender: tx.sender,
          timestamp: tx.timestamp,
          amountQort: typeof tx.amount === 'string' ? Number(tx.amount) : tx.amount,
        }))
        .filter((tx) => {
          if (!tx.sender) return false;
          if (!Number.isFinite(tx.timestamp) || tx.timestamp <= 0) return false;
          if (!Number.isFinite(tx.amountQort) || tx.amountQort <= 0) return false;
          if (
            typeof minQort === 'number' &&
            Number.isFinite(minQort) &&
            minQort > 0 &&
            tx.amountQort < minQort
          )
            return false;
          if (startMs && tx.timestamp < startMs) return false;
          if (endMs && tx.timestamp > endMs) return false;
          return true;
        })
        .sort((a, b) => a.timestamp - b.timestamp);

      setState({ status: 'loaded', items: rows });
      void ensureMany?.(rows.map((r) => r.sender));
    } catch (e: any) {
      setState({ status: 'error', error: e?.message || String(e) });
    }
  }, [atAddress, core, endsAt, ensureMany, minQort, startedAt, state.status]);

  const toggle = useCallback(() => {
    setExpanded((prev) => {
      const next = !prev;
      if (next) void load();
      return next;
    });
  }, [load]);

  return (
    <div>
      <Stack direction="row" spacing={0.5} alignItems="center">
        <span>
          Entries:{' '}
          {typeof displayCount === 'number' ? displayCount : '—'}
        </span>
        <Tooltip title={expanded ? 'Collapse entries' : 'Expand entries'}>
          <IconButton
            size="small"
            onClick={toggle}
            aria-label={expanded ? 'Collapse entries' : 'Expand entries'}
            aria-expanded={expanded}
          >
            {expanded ? (
              <KeyboardArrowUpIcon fontSize="small" />
            ) : (
              <KeyboardArrowDownIcon fontSize="small" />
            )}
          </IconButton>
        </Tooltip>
      </Stack>

      {expanded && (
        <div style={{ marginTop: 6 }}>
          {state.status === 'loading' && (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={14} thickness={6} />
              <span style={{ color: '#64748b', fontSize: 12 }}>
                Loading entries…
              </span>
            </Stack>
          )}
          {state.status === 'error' && (
            <Alert severity="error" variant="outlined">
              {state.error}
            </Alert>
          )}
          {state.status === 'loaded' && state.items.length === 0 && (
            <Alert severity="info" variant="outlined">
              No entry payments found.
            </Alert>
          )}
          {state.status === 'loaded' && state.items.length > 0 && (
            <div
              style={{
                display: 'grid',
                gap: 8,
                borderLeft: '2px solid #e2e8f0',
                paddingLeft: 10,
              }}
            >
              {state.items.map((tx, idx) => (
                <div key={`${tx.sender}:${tx.timestamp}:${idx}`}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <AccountIdentity
                      address={tx.sender}
                      name={names[tx.sender]}
                      avatarSize={18}
                    />
                    <Tooltip title={formatQortFull(tx.amountQort)}>
                      <span>{formatQortList(tx.amountQort)} QORT</span>
                    </Tooltip>
                  </Stack>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {formatAbsolute(tx.timestamp)} ({formatRelative(tx.timestamp)})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default LotteryEntriesExpander;
