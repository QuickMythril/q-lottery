// src/services/chain/qortalNodeAdapter.ts
import type { ChainLotteryAdapter, RawLottery } from './lotteryAdapter'
import { normalize, toDetails } from './lotteryAdapter'
import type { FetchLike } from '../http/fetcher'
import { getBoundFetch } from '../http/fetcher'

export type QortalNodeAdapterOptions = {
  baseUrl?: string
  fetchImpl?: FetchLike
  limit?: number
}

function join(base: string, path: string) {
  if (!base) return path
  if (base.endsWith('/') && path.startsWith('/')) return base + path.slice(1)
  if (!base.endsWith('/') && !path.startsWith('/')) return base + '/' + path
  return base + path
}

function parseMinQort(tags?: string, description?: string): number | undefined {
  if (tags) {
    const n = Number(String(tags).trim())
    if (!Number.isNaN(n) && Number.isFinite(n)) return n
  }
  if (description) {
    const m = description.match(/Send exactly\s+([0-9]+(?:\.[0-9]+)?)\s+QORT/i)
    if (m) {
      const n = Number(m[1])
      if (!Number.isNaN(n) && Number.isFinite(n)) return n
    }
  }
  return undefined
}

type Tx = {
  aTAddress: string
  aTType?: string
  name?: string
  description?: string
  tags?: string
  timestamp?: number
}

type AtDetails = {
  ATAddress: string
  creation?: number
  isFinished?: boolean
  isSleeping?: boolean
  hadFatalError?: boolean
}

export class QortalNodeLotteryAdapter implements ChainLotteryAdapter {
  private baseUrl: string
  private fetcher: FetchLike
  private defaultLimit: number

  constructor(opts?: QortalNodeAdapterOptions) {
    this.baseUrl = opts?.baseUrl ?? ''
    this.fetcher = getBoundFetch(opts?.fetchImpl)
    this.defaultLimit = opts?.limit ?? 200
  }

  private async getJson<T>(url: string): Promise<T> {
    const res = await this.fetcher(url)
    if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${res.statusText}`)
    const ct = (res as any).headers?.get ? ((res as any).headers.get('content-type') || '') : ''
    if (ct.includes('application/json')) return await (res as any).json() as T
    const text = await (res as any).text()
    try { return JSON.parse(text) as T } catch {
      throw new Error('Unexpected response: not JSON')
    }
  }

  private async fetchRecentDeploys(limit?: number): Promise<Tx[]> {
    const url = join(this.baseUrl, `/transactions/search?txType=DEPLOY_AT&confirmationStatus=CONFIRMED&limit=${limit ?? this.defaultLimit}&reverse=true`)
    const arr = await this.getJson<any>(url)
    if (!Array.isArray(arr)) return []
    return arr.filter((t) => t && t.aTType === 'LOTTERY')
  }

  private async fetchAt(addr: string): Promise<AtDetails | null> {
    const url = join(this.baseUrl, `/at/${addr}`)
    try { return await this.getJson<AtDetails>(url) } catch { return null }
  }

  private async hydrate(raw: Tx): Promise<RawLottery & { failed?: boolean } | null> {
    const d = await this.fetchAt(raw.aTAddress)
    const minQort = parseMinQort(raw.tags, raw.description)
    const startedAt = d?.creation ?? raw.timestamp
    const ended = d?.isFinished === true
    const failed = d?.hadFatalError === true
    const endsAt = ended ? (startedAt ?? Date.now() - 1) : undefined
    const obj: RawLottery & { failed?: boolean } = {
      atAddress: raw.aTAddress,
      name: raw.name,
      minQort: typeof minQort === 'number' ? minQort : undefined,
      windowMinutes: undefined,
      startedAt,
      endsAt,
      tags: raw.tags ? [raw.tags] : undefined,
      description: raw.description,
      failed
    } as any
    return obj
  }

  async listActiveLotteries() {
    const txs = await this.fetchRecentDeploys()
    const raws = await Promise.all(txs.map((t) => this.hydrate(t)))
    const valid = (raws.filter(Boolean) as (RawLottery & { failed?: boolean })[])
    const items = valid.map((r) => {
      const it = normalize(r)
      return { ...it, failed: r.failed }
    })
    return items.filter((it) => it.status !== 'ended' && !it.failed)
  }

  async listHistoricalLotteries(opts?: { limit?: number; cursor?: string }) {
    const txs = await this.fetchRecentDeploys(opts?.limit)
    const raws = await Promise.all(txs.map((t) => this.hydrate(t)))
    const valid = (raws.filter(Boolean) as (RawLottery & { failed?: boolean })[])
    const items = valid.map((r) => {
      const it = normalize(r)
      return { ...it, failed: r.failed }
    })
    return { items: items.filter((it) => it.status === 'ended' || it.failed), nextCursor: undefined }
  }

  async getLotteryDetails(atAddress: string) {
    const d = await this.fetchAt(atAddress)
    if (!d) return null
    const raw: RawLottery = { atAddress, startedAt: d.creation }
    const det = toDetails(raw)
    ;(det as any).failed = d.hadFatalError === true
    return det
  }
}
