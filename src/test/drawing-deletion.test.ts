import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ from: vi.fn(), storageFrom: vi.fn(), remove: vi.fn(), select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn(), delete: vi.fn(), in: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: m.from, storage: { from: m.storageFrom } } }));
import { deleteScans } from "@/lib/world.server";
beforeEach(() => {
  vi.clearAllMocks(); const q = { select: m.select, eq: m.eq, order: m.order, limit: m.limit, in: m.in, delete: m.delete };
  m.from.mockReturnValue(q); m.select.mockReturnValue(q); m.eq.mockReturnValue(q); m.order.mockReturnValue(q); m.delete.mockReturnValue(q);
  m.in.mockResolvedValue({ error: null }); m.storageFrom.mockReturnValue({ remove: m.remove }); m.remove.mockResolvedValue({ error: null });
});
describe("checked city-scoped drawing deletion", () => {
  it("drains multiple pages rather than deleting just one result page", async () => {
    m.limit.mockResolvedValueOnce({ data: [{ id: "one", image_path: "one.png" }], error: null }).mockResolvedValueOnce({ data: [{ id: "two", image_path: "two.png" }], error: null }).mockResolvedValueOnce({ data: [], error: null });
    expect(await deleteScans("all", "frisco")).toBe(2);
    expect(m.eq).toHaveBeenCalledWith("city_id", "frisco");
    expect(m.remove).toHaveBeenNthCalledWith(1, ["one.png"]); expect(m.remove).toHaveBeenNthCalledWith(2, ["two.png"]);
    expect(m.in).toHaveBeenNthCalledWith(1, "id", ["one"]); expect(m.in).toHaveBeenNthCalledWith(2, "id", ["two"]);
  });
  it("does not delete records when their picture deletion fails", async () => {
    m.limit.mockResolvedValueOnce({ data: [{ id: "one", image_path: "one.png" }], error: null });
    m.remove.mockResolvedValueOnce({ error: { message: "storage unavailable" } });
    await expect(deleteScans("all", "frisco")).rejects.toThrow("storage unavailable");
    expect(m.delete).not.toHaveBeenCalled();
  });
});
