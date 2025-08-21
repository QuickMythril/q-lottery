# Name Resolution

## Endpoint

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
