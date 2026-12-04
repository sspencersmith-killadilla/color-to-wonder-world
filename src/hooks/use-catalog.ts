import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { CHARACTERS, mergeCatalog } from "@/lib/characters/registry";
import { allowedInWorld, type CharacterWorlds } from "@/lib/world-rules";
import { getCatalog } from "@/lib/world.functions";
import { characterArea } from "@/lib/world-areas";

/** For one screen (default main): all characters (built-ins instantly, staff-added once loaded) and those allowed in the current world. */
export function useCatalog(screen?: string) {
  const fetcher = useServerFn(getCatalog);
  const q = useQuery({ queryKey: ["catalog", screen ?? "main"], queryFn: () => fetcher({ data: { screen } }), staleTime: 30_000 });
  const characters = useMemo(() => (q.data ? mergeCatalog(q.data.custom) : CHARACTERS), [q.data]);
  const characterWorlds: CharacterWorlds = q.data?.characterWorlds ?? {};
  const theme = q.data?.theme;
  const areas = q.data?.worlds.find((w) => w.id === theme)?.areas ?? null;
  const available = useMemo(
    () => (theme ? characters.filter((c) => allowedInWorld(characterWorlds, c.id, theme) && characterArea(c, areas) !== null) : characters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [characters, theme, JSON.stringify(characterWorlds), JSON.stringify(areas)],
  );
  return { characters, available, theme, areas, worlds: q.data?.worlds ?? [], characterWorlds, query: q };
}
