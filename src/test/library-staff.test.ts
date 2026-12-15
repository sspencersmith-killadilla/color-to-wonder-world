import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireStaff: vi.fn(), listScreens: vi.fn(), getSettings: vi.fn(),
  listCustomCharacters: vi.fn(), listCustomWorlds: vi.fn(), customCharacterExists: vi.fn(),
  update: vi.fn(), eq: vi.fn(), from: vi.fn(), insert: vi.fn(),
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
  mocks.getSettings.mockResolvedValue({ character_worlds: {}, archived_characters: [], archived_worlds: [] });
  mocks.listCustomCharacters.mockResolvedValue([]); mocks.listCustomWorlds.mockResolvedValue([]);
  mocks.customCharacterExists.mockResolvedValue(false);
  mocks.from.mockReturnValue({ update: mocks.update, insert: mocks.insert });
  mocks.insert.mockResolvedValue({ error: null });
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

describe("new character world choices", () => {
  const input = { pin: "frisco-test", label: "Test Turtle", zone: "ocean", motion: "swim", size: 0.12, artData: "data:image/png;base64,AAAA", worlds: ["ocean-reef"] };
  it("requires at least one world before creating a character", async () => {
    expect(() => staffFunctions.addCustomCharacter({ data: { ...input, worlds: [] } })).toThrow();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("refuses archived worlds and another library's custom world", async () => {
    mocks.getSettings.mockResolvedValue({ character_worlds: {}, archived_worlds: ["ocean-reef"] });
    await expect(staffFunctions.addCustomCharacter({ data: input })).rejects.toThrow("Choose active worlds");
    await expect(staffFunctions.addCustomCharacter({ data: { ...input, worlds: ["w-other-library"] } })).rejects.toThrow("Choose active worlds");
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("saves only selected worlds and retains existing assignments before activation", async () => {
    mocks.getSettings.mockResolvedValue({ character_worlds: { fish: ["storybook"] }, archived_worlds: [] });
    mocks.listCustomWorlds.mockResolvedValue([{ id: "w-frisco-reef" }]);
    mocks.eq.mockResolvedValueOnce({ error: null }).mockReturnValueOnce({ eq: mocks.eq });
    const result = await staffFunctions.addCustomCharacter({ data: { ...input, worlds: ["ocean-reef", "w-frisco-reef", "ocean-reef"] } });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ id: result.id, city_id: "frisco", active: false }));
    expect(mocks.update).toHaveBeenNthCalledWith(1, { character_worlds: { fish: ["storybook"], [result.id]: ["ocean-reef", "w-frisco-reef"] } });
    expect(mocks.update).toHaveBeenNthCalledWith(2, { active: true });
    expect(mocks.eq).toHaveBeenCalledWith("city_id", "frisco");
  });
  it("never activates a character if saving its world choices fails", async () => {
    mocks.eq.mockResolvedValueOnce({ error: { message: "Save failed" } });
    await expect(staffFunctions.addCustomCharacter({ data: input })).rejects.toThrow("Save failed");
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update).not.toHaveBeenCalledWith({ active: true });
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


describe("world and screen archives", () => {
  it("archives a built-in world for the caller's library without changing screens", async () => {
    await staffFunctions.setWorldArchived({ data: { pin: "frisco-test", id: "storybook", archived: true } });
    expect(mocks.update).toHaveBeenCalledWith({ archived_worlds: ["storybook"] });
    expect(mocks.eq).toHaveBeenCalledWith("city_id", "frisco");
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(mocks.from).toHaveBeenCalledWith("world_settings");
  });
  it("restores a world without removing other archived worlds", async () => {
    mocks.getSettings.mockResolvedValue({ archived_worlds: ["storybook", "ocean"] });
    await staffFunctions.setWorldArchived({ data: { pin: "frisco-test", id: "storybook", archived: false } });
    expect(mocks.update).toHaveBeenCalledWith({ archived_worlds: ["ocean"] });
  });
  it("keeps at least one active screen", async () => {
    mocks.listScreens.mockResolvedValue([{ id: "frisco-main", archived: false }]);
    await expect(staffFunctions.setScreenArchived({ data: { pin: "frisco-test", id: "frisco-main", archived: true } })).rejects.toThrow("Keep at least one active screen");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("cannot archive another library's screen", async () => {
    await expect(staffFunctions.setScreenArchived({ data: { pin: "frisco-test", id: "main", archived: true } })).rejects.toThrow("Unknown screen");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("archives only the selected screen in the caller's city", async () => {
    mocks.listScreens.mockResolvedValue([{ id: "frisco-main", archived: false }, { id: "frisco-room", archived: false }]);
    mocks.eq.mockReturnValueOnce({ eq: mocks.eq });
    await staffFunctions.setScreenArchived({ data: { pin: "frisco-test", id: "frisco-room", archived: true } });
    expect(mocks.update).toHaveBeenCalledWith({ archived: true });
    expect(mocks.eq).toHaveBeenCalledWith("id", "frisco-room");
    expect(mocks.eq).toHaveBeenCalledWith("city_id", "frisco");
  });
  it("restores the same screen without overwriting its theme or samples", async () => {
    mocks.listScreens.mockResolvedValue([{ id: "frisco-main", archived: false }, { id: "frisco-room", archived: true }]);
    mocks.eq.mockReturnValueOnce({ eq: mocks.eq });
    await staffFunctions.setScreenArchived({ data: { pin: "frisco-test", id: "frisco-room", archived: false } });
    expect(mocks.update).toHaveBeenCalledWith({ archived: false });
    expect(mocks.eq).toHaveBeenCalledWith("id", "frisco-room");
  });
});
