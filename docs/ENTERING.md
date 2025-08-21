# Entering a Lottery

## Action

Use `qortalRequest` with **SEND_COIN**:

```ts
await qortalRequest({
  action: 'SEND_COIN',
  coin: 'QORT',
  recipient: atAddress, // or destinationAddress; prefer recipient
  amount: exactMinQort, // UI supplies exact min
});
```

## Rationale

- **UI sends the exact minimum** for clarity and fairness.
- Counting logic treats any payment **≥ min** as a valid entry (per project decision).

## UI behavior

- Show an **Enter** button on active lotteries.
- Disable the button and show **"You’re in"** if `userEntered` is true.
- After a successful send, refresh only that card (recompute pot, entries, badge).

## Duplicate entry prevention

- `userEntered` is computed by scanning in-window payments where sender == user and `amount ≥ min`.
- The button remains disabled for users who have already entered.
