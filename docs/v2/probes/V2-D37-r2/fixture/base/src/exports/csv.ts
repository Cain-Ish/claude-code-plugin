const cell = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;

export function toCsv<T extends object>(rows: T[], columns: (keyof T & string)[]): string {
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n');
}
