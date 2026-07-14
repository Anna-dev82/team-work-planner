export function createId(prefix: string) {
  const uuid = createUuid();
  return `${prefix}_${uuid}`;
}

/** Raw UUID for Supabase / Postgres uuid columns. */
export function createUuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-4${Math.random()
    .toString(16)
    .slice(2, 5)}-a${Math.random().toString(16).slice(2, 5)}-${Math.random().toString(16).slice(2, 14)}`.slice(
    0,
    36,
  );
}
