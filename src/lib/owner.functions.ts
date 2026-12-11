import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CITY_ID } from "./cities";
import { listOwnerLibraries, ownerSession, removeLibrary, requireOwner, resetLibraryPin, unlockOwner } from "./owner.server";

export const getOwnerStatus = createServerFn({ method: "GET" }).handler(async () => {
  try { await requireOwner(); return { signedIn: true }; } catch { return { signedIn: false }; }
});
export const ownerLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1).max(256) }).parse(d))
  .handler(async ({ data }) => unlockOwner(data.password));
export const ownerLogout = createServerFn({ method: "POST" }).handler(async () => {
  await (await ownerSession()).clear(); return { ok: true };
});
export const getOwnerLibraries = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ page: z.number().int().min(0).max(10000) }).parse(d))
  .handler(async ({ data }) => listOwnerLibraries(data.page));
export const ownerResetPin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().regex(CITY_ID), pin: z.string().regex(/^\d{4,12}$/) }).parse(d))
  .handler(async ({ data }) => { await resetLibraryPin(data.id, data.pin); return { ok: true }; });
export const ownerRemoveLibrary = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().regex(CITY_ID) }).parse(d))
  .handler(async ({ data }) => { await removeLibrary(data.id); return { ok: true }; });
