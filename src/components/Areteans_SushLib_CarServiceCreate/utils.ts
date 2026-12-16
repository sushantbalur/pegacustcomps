export interface Option {
  id: string;
  name: string;
}

/** Strips the '@P ' annotation from a raw metadata value: '@P .Vehicle.VIN' -> '.Vehicle.VIN'. */
export const toPropertyPath = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/^@P\s+/, '') : '');

/** '.Customer.CustomerID' -> '.Customer.pyFullName' (the display field the view already uses). */
export const siblingPath = (path: string, field: string): string => `${path.slice(0, path.lastIndexOf('.'))}.${field}`;

/**
 * Maps a data view response to options; tolerates a missing or non-array payload.
 * The first non-empty name field wins (D_CustomerContactList returns FullName, the others pyFullName).
 */
export const toOptions = (response: unknown, idField: string, nameFields: string[]): Option[] => {
  const rows = (response as { data?: { data?: unknown } } | undefined)?.data?.data;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row: Record<string, unknown>) => {
      const id = String(row?.[idField] ?? '');
      const name = nameFields.map((f) => row?.[f]).find((v) => v !== undefined && v !== null && v !== '');
      return { id, name: String(name ?? id) };
    })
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

/** 'Hiroshi Tanaka' -> 'HT'; one word -> its first two letters. */
export const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/** 'Create Car Service' -> ['Create', 'Car Service'] for the two-line title. */
export const splitTitle = (title: string): [string, string] => {
  const i = title.indexOf(' ');
  return i < 0 ? ['', title] : [title.slice(0, i), title.slice(i + 1)];
};
