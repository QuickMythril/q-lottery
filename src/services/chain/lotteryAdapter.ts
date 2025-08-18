import type { LotteryListItem, LotteryDetails } from '../../models/lottery'

// Adapter interface to decouple UI from data source (node, indexer, QDN)
export interface ChainLotteryAdapter {
  listActiveLotteries(): Promise<LotteryListItem[]>
  listHistoricalLotteries(opts?: { limit?: number; cursor?: string }): Promise<{ items: LotteryListItem[]; nextCursor?: string }>
  getLotteryDetails(atAddress: string): Promise<LotteryDetails | null>
}

// Primary implementation placeholder (direct node). Replace method bodies in M1.
export class DirectNodeLotteryAdapter implements ChainLotteryAdapter {
  async listActiveLotteries(): Promise<LotteryListItem[]> {
    return []
  }
  async listHistoricalLotteries(_opts?: { limit?: number; cursor?: string }): Promise<{ items: LotteryListItem[]; nextCursor?: string }> {
    return { items: [], nextCursor: undefined }
  }
  async getLotteryDetails(_atAddress: string): Promise<LotteryDetails | null> {
    return null
  }
}
