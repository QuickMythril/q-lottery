type Entry<V> = { v: V; exp: number };

export class TtlCache<K, V> {
  private map = new Map<any, Entry<V>>();
  constructor(private ttlMs: number) {}
  get(key: K): V | undefined {
    const e = this.map.get(key as any);
    if (!e) return undefined;
    if (e.exp < Date.now()) {
      this.map.delete(key as any);
      return undefined;
    }
    return e.v;
  }
  set(key: K, val: V) {
    this.map.set(key as any, { v: val, exp: Date.now() + this.ttlMs });
  }
  async getOrFetch(key: K, fetcher: () => Promise<V>): Promise<V> {
    const existing = this.map.get(key as any);
    if (existing) {
      if (existing.exp >= Date.now()) return existing.v;
      this.map.delete(key as any);
    }
    const v = await fetcher();
    this.set(key, v);
    return v;
  }
  clear() {
    this.map.clear();
  }
}
