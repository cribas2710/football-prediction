export type Direction = "asc" | "desc";
export type Sort = { key: string; dir: Direction };
export type Column<T> = {
  key: string;
  label: string;
  /** Nombre completo y explicacion que se abren desde el encabezado. */
  name?: string;
  help?: string;
  value: (row: T) => number | null;
  lowerIsBetter?: boolean;
};

/** El primer clic ordena siempre de mejor a peor. */
export const firstDirection = <T>(column: Column<T>): Direction => (column.lowerIsBetter ? "asc" : "desc");

export const nextSort = <T>(column: Column<T>, current: Sort): Sort =>
  current.key === column.key
    ? { key: column.key, dir: current.dir === "asc" ? "desc" : "asc" }
    : { key: column.key, dir: firstDirection(column) };

export function sortRows<T>(rows: T[], columns: Column<T>[], sort: Sort): T[] {
  const column = columns.find((c) => c.key === sort.key);
  if (!column) return rows;
  return [...rows].sort((a, b) => {
    // Un dato ausente puede llegar como null o como NaN.
    const [x, y] = [column.value(a), column.value(b)].map((v) => (Number.isNaN(v) ? null : v));
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return sort.dir === "asc" ? x - y : y - x;
  });
}
