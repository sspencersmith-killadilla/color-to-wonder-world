import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ from: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: m.from } }));
import { getScreen } from "@/lib/world.server";
beforeEach(() => { vi.clearAllMocks(); const q = { eq: m.eq, select: m.select, maybeSingle: m.maybeSingle }; m.from.mockReturnValue(q); m.eq.mockReturnValue(q); m.select.mockReturnValue(q); });
describe("screen resolution never crosses library boundaries", () => {
  it("omitted screen means the founding main screen", async () => {
    m.maybeSingle.mockResolvedValue({ data: { id: "main", city_id: "main" }, error: null });
    expect((await getScreen(undefined)).id).toBe("main"); expect(m.eq).toHaveBeenCalledWith("id", "main");
  });
  it("uses exactly the requested city's active screen", async () => {
    m.maybeSingle.mockResolvedValue({ data: { id: "frisco-main", city_id: "frisco" }, error: null });
    expect((await getScreen("frisco-main")).cityId).toBe("frisco"); expect(m.eq).toHaveBeenCalledWith("archived", false);
  });
  it("unavailable explicit screen never falls back to another city", async () => {
    m.maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(getScreen("frisco-room")).rejects.toThrow("screen is unavailable");
    expect(m.eq).toHaveBeenCalledWith("id", "frisco-room"); expect(m.eq).not.toHaveBeenCalledWith("id", "main");
  });
});
