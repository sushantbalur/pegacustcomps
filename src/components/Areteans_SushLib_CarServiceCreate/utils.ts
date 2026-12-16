export interface Option {
  id: string;
  name: string;
}

/** Strips the '@P ' annotation from a raw metadata value: '@P .Vehicle.VIN' -> '.Vehicle.VIN'. */
export const toPropertyPath = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/^@P\s+/, '') : '');

/** '.Customer.CustomerID' -> '.Customer.pyFullName' (the display field the view already uses). */
export const siblingPath = (path: string, field: string): string => `${path.slice(0, path.lastIndexOf('.'))}.${field}`;

/** Maps a data view response to options; tolerates a missing or non-array payload. */
export const toOptions = (response: unknown, idField: string, nameField: string): Option[] => {
  const rows = (response as { data?: { data?: unknown } } | undefined)?.data?.data;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row: Record<string, unknown>) => ({
      id: String(row?.[idField] ?? ''),
      name: String(row?.[nameField] ?? row?.[idField] ?? ''),
    }))
    .filter((option) => option.id !== '');
};

/** Case-insensitive contains match on id or name. The data pages are not queryable, so filtering runs here. */
export const filterOptions = (options: Option[], query: string): Option[] => {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((o) => o.id.toLowerCase().includes(q) || o.name.toLowerCase().includes(q));
};

export const toMax = (value: unknown, fallback = 10): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};
