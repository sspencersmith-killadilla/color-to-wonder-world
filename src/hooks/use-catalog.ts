import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { CHARACTERS, mergeCatalog } from "@/lib/characters/registry";
import { allowedInWorld, type CharacterWorlds } from "@/lib/world-rules";
import { getCatalog, getStaffCatalog } from "@/lib/world.functions";
import { characterArea } from "@/lib/world-areas";
import { sheetsAvailable } from "@/lib/sheet-archive";

/** For one screen (default main): all characters (built-ins instantly, staff-added once loaded) and those allowed in the current world. */
export function useCatalog(screen?: string, staffPin?: string) {
  const fetcher = useServerFn(getCatalog);
  const staffFetcher = useServerFn(getStaffCatalog);
  const q = useQuery({ queryKey: ["catalog", staffPin ?? "public", screen ?? "default"], queryFn: () => staffPin ? staffFetcher({ data: { pin: staffPin, ...(screen ? { screen } : {}) } }) : fetcher({ data: { screen } }), staleTime: 30_000 });
  const characters = useMemo(() => (q.data ? mergeCatalog(q.data.custom) : CHARACTERS), [q.data]);
  const characterWorlds: CharacterWorlds = q.data?.characterWorlds ?? {};
  const theme = q.data?.theme;
  const areas = q.data?.worlds.find((w) => w.id === theme)?.areas ?? null;
  const archivedCharacters = q.data?.archivedCharacters ?? [];
  const available = useMemo(
    () => sheetsAvailable(theme ? characters.filter((c) => allowedInWorld(characterWorlds, c.id, theme) && characterArea(c, areas) !== null) : characters, archivedCharacters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [characters, theme, JSON.stringify(characterWorlds), JSON.stringify(areas), JSON.stringify(archivedCharacters)],
  );
  return { characters, archivedWorlds: q.data?.archivedWorlds ?? [], archivedCharacters, available, theme, areas, worlds: q.data?.worlds ?? [], characterWorlds, query: q };
}
