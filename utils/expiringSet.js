class ExpiringSet {
  constructor(ttlMs) {
    this.ttlMs = ttlMs;
    this.entries = new Map();
  }

  add(key) {
    const now = Date.now();
    for (const [entry, expiresAt] of this.entries) {
      if (expiresAt > now) break;
      this.entries.delete(entry);
    }
    if (this.entries.has(key)) return false;
    this.entries.set(key, now + this.ttlMs);
    return true;
  }
}

module.exports = { ExpiringSet };
