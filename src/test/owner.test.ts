import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ session: { data: {} as { verified?: string }, update: vi.fn(), clear: vi.fn() }, from: vi.fn(), deleteScans: vi.fn(), hashPin: vi.fn(), header: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ useSession: vi.fn(async () => m.session), setResponseHeader: m.header }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: m.from } }));
vi.mock("@/lib/world.server", () => ({ MAIN_CITY: "main", deleteScans: m.deleteScans, hashPin: m.hashPin }));
import { ownerPasswordMatches, requireOwner, unlockOwner, listOwnerLibraries, removeLibrary, resetLibraryPin } from "@/lib/owner.server";
beforeEach(() => {
  vi.clearAllMocks(); m.session.data = {};
  vi.stubEnv("OWNER_PASSWORD", "owner-test-password-only"); vi.stubEnv("STAFF_PIN", "staff-test"); vi.stubEnv("OWNER_SESSION_SECRET", "session-test-key-at-least-thirty-two-characters");
  m.session.update.mockImplementation(async (data) => { m.session.data = data; });
});
describe("separate owner access", () => {
  it("rejects staff credentials and accepts only the separate owner password", () => {
    expect(ownerPasswordMatches("staff-test", "owner-test-password-only", "staff-test")).toBe(false);
    expect(ownerPasswordMatches("owner-test-password-only", "owner-test-password-only", "staff-test")).toBe(true);
  });
  it("fails closed for missing, short or reused owner passwords", () => {
    expect(ownerPasswordMatches("anything", undefined, "staff-test")).toBe(false);
    expect(ownerPasswordMatches("short", "short", "staff-test")).toBe(false);
    expect(ownerPasswordMatches("staff-test-password", "staff-test-password", "staff-test-password")).toBe(false);
  });
  it("does not give owner access to an unsigned session", async () => {
    await expect(requireOwner()).rejects.toThrow("Owner sign-in required");
  });
  it("keeps a verified encrypted session and revokes it when the owner password changes", async () => {
    expect(await unlockOwner("owner-test-password-only")).toEqual({ ok: true });
    await expect(requireOwner()).resolves.toBe(m.session);
    vi.stubEnv("OWNER_PASSWORD", "different-test-owner-password");
    await expect(requireOwner()).rejects.toThrow("Owner sign-in required");
  });
  it("checks owner access before reading libraries", async () => {
    await expect(listOwnerLibraries(0)).rejects.toThrow("Owner sign-in required"); expect(m.from).not.toHaveBeenCalled();
  });
  it("checks owner access before resetting a library PIN", async () => {
    await expect(resetLibraryPin("frisco", "1234")).rejects.toThrow("Owner sign-in required"); expect(m.from).not.toHaveBeenCalled();
  });
  it("checks owner access before removing a library", async () => {
    await expect(removeLibrary("frisco")).rejects.toThrow("Owner sign-in required"); expect(m.deleteScans).not.toHaveBeenCalled(); expect(m.from).not.toHaveBeenCalled();
  });
  it("never removes the founding library", async () => {
    await unlockOwner("owner-test-password-only"); await expect(removeLibrary("main")).rejects.toThrow("cannot be removed"); expect(m.from).not.toHaveBeenCalled();
  });
  it("removes only the selected library and checks cleanup before marking it removed", async () => {
    await unlockOwner("owner-test-password-only");
    const q = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: "frisco" }, error: null }), update: vi.fn() };
    q.select.mockReturnValue(q); q.update.mockReturnValue(q);
    q.eq.mockImplementation((column: string) => column === "city_id" ? Promise.resolve({ error: null }) : q);
    m.from.mockReturnValue(q); m.deleteScans.mockRejectedValue(new Error("storage deletion failed"));
    await expect(removeLibrary("frisco")).rejects.toThrow("storage deletion failed");
    expect(q.eq).toHaveBeenCalledWith("city_id", "frisco");
    expect(m.deleteScans).toHaveBeenCalledWith("all", "frisco");
    expect(q.update).toHaveBeenCalledTimes(1);
  });
});
