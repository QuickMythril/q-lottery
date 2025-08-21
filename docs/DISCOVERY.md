# Discovery (updated)

## UI enrichment

Use the composition factory to enrich a list item with creator, entries, pot, payout/winner, and userEntered:

```ts
import { createUiEnricher } from '@/features/discover/createUiEnricher';
import { fetchJson } from '@/services/http/fetcher';
import { getQortBalance } from '@/services/qortal/balance';

const enrichForUi = createUiEnricher({ fetchJson, getBalance: getQortBalance });
const derived = await enrichForUi({
  atAddress,
  cutoffTimestampMs,
  userAddress,
});
// merge into item and render creator/entries/pot/winner + "You're in" badge
```

For formatting min entry and end time:

```ts
import {
  formatMinEntryQort,
  formatEndsAt,
} from '@/features/discover/presenters';
```
