import { describe, expect, it } from "vitest";
import { cityIdFromName, splitCredential, staffCredential } from "@/lib/cities";

describe("city staff credentials", () => {
  it("a plain PIN belongs to the main installation", () => {
    expect(splitCredential("2436")).toEqual({ city: "main", pin: "2436" });
    expect(staffCredential(undefined, "2436")).toBe("2436");
  });
  it("another city's PIN is tied to that city", () => {
    expect(staffCredential("riverside", "1234")).toBe("riverside:1234");
    expect(splitCredential("riverside:1234")).toEqual({ city: "riverside", pin: "1234" });
  });
  it("turns a library name into a web name", () => {
    expect(cityIdFromName("Riverside Public Library!")).toBe("riverside-public-library");
  });
});
