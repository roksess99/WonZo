// A small LRU cache with a lifetime, in the server's memory. Allowed by
// .claude/rules/database.md: it holds nothing that cannot be fetched again,
// and no business state. The clock is injectable so a test needs no waiting.

export type LruOptions = { max: number; ttlMs: number; now: () => number };

export class LruCache<V> {
  private readonly entries = new Map<string, { value: V; expires: number }>();
  private readonly opts: LruOptions;

  /** Defaults: 500 addresses, 24 hours (D-41). */
  constructor(opts: Partial<LruOptions> = {}) {
    this.opts = { max: 500, ttlMs: 24 * 3_600_000, now: Date.now, ...opts };
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: string): V | undefined {
    const hit = this.entries.get(key);
    if (!hit) return undefined;
    if (this.opts.now() >= hit.expires) {
      this.entries.delete(key);
      return undefined;
    }
    // Re-insert: a Map iterates in insertion order, so the first key is the least recently used.
    this.entries.delete(key);
    this.entries.set(key, hit);
    return hit.value;
  }

  set(key: string, value: V): void {
    this.entries.delete(key);
    this.entries.set(key, { value, expires: this.opts.now() + this.opts.ttlMs });
    while (this.entries.size > this.opts.max) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  clear(): void {
    this.entries.clear();
  }
}
