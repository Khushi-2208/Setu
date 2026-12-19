/** Small in-memory cache with expiry. Protects API quotas; per server instance only. */
export class TtlCache<T> {
  private entries = new Map<string, { value: T; expires: number }>();

  constructor(private now: () => number = Date.now) {}

  get(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expires <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    this.entries.set(key, { value, expires: this.now() + ttlMs });
  }
}
