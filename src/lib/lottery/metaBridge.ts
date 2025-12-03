// src/lib/lottery/metaBridge.ts
// Compatibility getters for meta constants with sensible fallbacks.
export type LotteryMeta = {
  type: string;
  defaultFundingQort: number;
  assetId: number;
};

export async function getLotteryMeta(): Promise<LotteryMeta> {
  const fallback: LotteryMeta = {
    type: 'lottery',
    defaultFundingQort: 0.2,
    assetId: 0,
  };
  try {
    const mod: any = await import('./meta');
    const type =
      mod?.LOTTERY_AT_TYPE ||
      mod?.LOTTERY_TYPE ||
      mod?.TYPE ||
      'lottery';
    const defaultFundingQort =
      mod?.DEFAULT_FUNDING_QORT ??
      mod?.DEFAULT_FUNDING ??
      mod?.FUNDING_QORT ??
      0.2;
    const assetId = mod?.ASSET_ID ?? mod?.DEFAULT_ASSET_ID ?? 0;
    return { type, defaultFundingQort, assetId };
  } catch {
    return fallback;
  }
}

export default getLotteryMeta;
