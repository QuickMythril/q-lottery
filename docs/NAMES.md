# Name Resolution

## Endpoint

Primary (node API):

```ts
await fetch(`/names/address/${address}?limit=1&offset=0&reverse=false`).then((r) => r.json());
```

Fallback (Hub-only, when available):

```ts
await qortalRequest({
  action: 'GET_ACCOUNT_NAMES',
  address,
  limit: 20,
  offset: 0,
  reverse: false,
});
```

- Use the **first** name in the response as the primary.
- Cache per-session to avoid repeated calls.
- If no names are returned, show the **address**.
