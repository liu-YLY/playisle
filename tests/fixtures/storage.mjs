export function store(data = {}) {
  const raw = new Map(Object.entries(data));
  return {
    getItem: (k) => raw.get(k) ?? null,
    setItem: (k, v) => raw.set(k, v),
    removeItem: (k) => raw.delete(k),
  };
}
