export function doc<T extends { id: string; createdAt: Date; updatedAt: Date }>(
  row: T,
  extra: Record<string, unknown> = {},
) {
  const { id, createdAt, updatedAt, ...rest } = row;
  return {
    ...rest,
    ...extra,
    $id: id,
    $createdAt: createdAt.toISOString(),
    $updatedAt: updatedAt.toISOString(),
  };
}

export function list<T extends { id: string; createdAt: Date; updatedAt: Date }>(
  rows: T[],
  mapExtra?: (row: T) => Record<string, unknown>,
) {
  const documents = rows.map((row) => doc(row, mapExtra?.(row) ?? {}));
  return { documents, total: documents.length };
}
