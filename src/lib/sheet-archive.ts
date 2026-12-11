/** Archived IDs are library-owned settings, not deletions from the reference catalog. */
export function parseArchivedCharacters(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string"))] : [];
}

export function updateArchivedCharacters(value: unknown, id: string, archived: boolean): string[] {
  const ids = new Set(parseArchivedCharacters(value));
  if (archived) ids.add(id);
  else ids.delete(id);
  return [...ids];
}

export function sheetsAvailable<T extends { id: string }>(characters: T[], archived: string[]): T[] {
  return characters.filter((c) => !archived.includes(c.id));
}
