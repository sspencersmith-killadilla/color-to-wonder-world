import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireStaff: vi.fn(), listScreens: vi.fn(), getSettings: vi.fn(),
  listCustomCharacters: vi.fn(), listCustomWorlds: vi.fn(), customCharacterExists: vi.fn(),
  update: vi.fn(), eq: vi.fn(), from: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: (parse: (d: unknown) => unknown) => ({
    handler: (handler: (input: { data: unknown }) => unknown) => (input: { data: unknown }) => handler({ data: parse(input.data) }),
  }) }),
}));
vi.mock("@/lib/world.server", () => ({ ...mocks, MAIN_CITY: "main" }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import * as staffFunctions from "@/lib/world.functions";
import { sheetsAvailable, updateArchivedCharacters } from "@/lib/sheet-archive";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireStaff.mockImplementation(async (pin: string) => pin === "main-test" ? "main" : "frisco");
  mocks.listScreens.mockImplementation(async (city: string) => [{ id: city === "main" ? "main" : `${city}-main`, theme: "storybook" }]);
  mocks.getSettings.mockResolvedValue({ character_worlds: {}, archived_characters: [] });
  mocks.listCustomCharacters.mockResolvedValue([]); mocks.listCustomWorlds.mockResolvedValue([]);
  mocks.customCharacterExists.mockResolvedValue(false);
  mocks.from.mockReturnValue({ update: mocks.update });
  mocks.update.mockReturnValue({ eq: mocks.eq }); mocks.eq.mockResolvedValue({ error: null });
});

describe("library staff privacy", () => {
  it("the founding staff catalog reads only the founding library", async () => {
    await staffFunctions.getStaffCatalog({ data: { pin: "main-test" } });
    expect(mocks.listCustomCharacters).toHaveBeenCalledWith("main");
    expect(mocks.listCustomWorlds).toHaveBeenCalledWith("main");
    expect(mocks.getSettings).toHaveBeenCalledWith("main");
  });
  it("refuses a different city's screen even for founding staff", async () => {
    await expect(staffFunctions.getStaffCatalog({ data: { pin: "main-test", screen: "frisco-main" } })).rejects.toThrow("Screen unavailable");
    expect(mocks.listCustomCharacters).not.toHaveBeenCalled();
  });
  it("a city cannot request the founding library's screen", async () => {
    await expect(staffFunctions.getStaffCatalog({ data: { pin: "frisco-test", screen: "main" } })).rejects.toThrow("Screen unavailable");
    expect(mocks.getSettings).not.toHaveBeenCalled();
  });
  it("exposes no directory, other-city PIN change or other-city deletion endpoint", () => {
    expect("getCities" in staffFunctions).toBe(false);
    expect("changeCityPin" in staffFunctions).toBe(false);
    expect("deleteCity" in staffFunctions).toBe(false);
  });
});

describe("library coloring sheet archives", () => {
  it("archives a built-in sheet only for the authenticated library", async () => {
    await staffFunctions.setSheetArchived({ data: { pin: "frisco-test", characterId: "fish", archived: true } });
    expect(mocks.update).toHaveBeenCalledWith({ archived_characters: ["fish"] });
    expect(mocks.eq).toHaveBeenCalledWith("city_id", "frisco");
  });
  it("cannot archive a custom character from another library", async () => {
    await expect(staffFunctions.setSheetArchived({ data: { pin: "frisco-test", characterId: "c-main-pig", archived: true } })).rejects.toThrow("Unknown character");
    expect(mocks.customCharacterExists).toHaveBeenCalledWith("c-main-pig", "frisco");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("restores a sheet without losing the remaining archives", async () => {
    mocks.getSettings.mockResolvedValue({ archived_characters: ["fish", "bird"] });
    await staffFunctions.setSheetArchived({ data: { pin: "frisco-test", characterId: "fish", archived: false } });
    expect(mocks.update).toHaveBeenCalledWith({ archived_characters: ["bird"] });
    expect(mocks.eq).toHaveBeenCalledWith("city_id", "frisco");
  });
  it("hides archived sheets from choices without deleting the reference catalog", () => {
    const catalog = [{ id: "fish" }, { id: "bird" }];
    expect(sheetsAvailable(catalog, ["fish"])).toEqual([{ id: "bird" }]);
    expect(catalog).toHaveLength(2);
    expect(sheetsAvailable(catalog, updateArchivedCharacters(["fish"], "fish", false))).toEqual(catalog);
  });
});
