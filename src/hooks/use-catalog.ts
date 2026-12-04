import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { CHARACTERS, mergeCatalog } from "@/lib/characters/registry";
import { allowedInWorld, type CharacterWorlds } from "@/lib/world-rules";
import { getCatalog } from "@/lib/world.functions";

/** For one screen (default main): all characters (built-ins instantly, staff-added once loaded) and those allowed in the current world. */
export function useCatalog(screen?: string) {
  const fetcher = useServerFn(getCatalog);
  const q = useQuery({ queryKey: ["catalog", screen ?? "main"], queryFn: () => fetcher({ data: { screen } }), staleTime: 30_000 });
  const characters = useMemo(() => (q.data ? mergeCatalog(q.data.custom) : CHARACTERS), [q.data]);
  const characterWorlds: CharacterWorlds = q.data?.characterWorlds ?? {};
  const theme = q.data?.theme;
  const available = useMemo(
    () => (theme ? characters.filter((c) => allowedInWorld(characterWorlds, c.id, theme)) : characters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [characters, theme, JSON.stringify(characterWorlds)],
  );
  return { characters, available, theme, worlds: q.data?.worlds ?? [], characterWorlds, query: q };
}
