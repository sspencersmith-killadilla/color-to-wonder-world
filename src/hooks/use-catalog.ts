import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { CHARACTERS, mergeCatalog } from "@/lib/characters/registry";
import { getCatalog } from "@/lib/world.functions";

/** All characters kids can pick: built-ins (instant) plus staff-added ones once loaded. */
export function useCatalog() {
  const fetcher = useServerFn(getCatalog);
  const q = useQuery({ queryKey: ["catalog"], queryFn: () => fetcher(), staleTime: 30_000 });
  const characters = useMemo(() => (q.data ? mergeCatalog(q.data.custom) : CHARACTERS), [q.data]);
  return { characters, theme: q.data?.theme, query: q };
}
