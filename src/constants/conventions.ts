// Defaults & helpers for Lottery deployment UI, inferred from existing on-chain ATs.
export const DEFAULT_TYPE = "LOTTERY";            // common on-chain: "LOTTERY" (sometimes "lottery")
export const DEFAULT_TAGS = (entryQort: number) => `lottery,${entryQort.toFixed(1)}`; // on-chain often just "5.2" or "20"
export const DEFAULT_NAME = (minutes: number) =>
  minutes >= 10000 ? `Q-Lottery ${Math.round(minutes/1440)}d` :
  minutes >= 1440  ? `Q-Lottery 24h` :
  minutes >= 60    ? `Q-Lottery ${Math.round(minutes/60)}h` :
                     `Q-Lottery ${minutes}m`;

export const DESCRIPTION_TEMPLATE = (entryQort: number, payoutText: string) =>
  `Qortal lottery: ${payoutText}. Send exactly ${entryQort.toFixed(1)} QORT to enter. ` +
  `Amounts over ${entryQort.toFixed(1)} QORT and multiple payments DO NOT increase chance of winning!`;

export const DEFAULT_ASSET_ID = 0;                // QORT
export const DEFAULT_FUND_QORT = 0.2;            // safe minimum for activation/ops; creators can raise for seeded pots
