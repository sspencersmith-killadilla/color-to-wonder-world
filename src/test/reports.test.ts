import { describe, expect, it } from "vitest";
import { NOT_A_SHEET_REASON } from "@/lib/outline-match";
import { clampRange, dailyCsv, holdKey, percentChange, presetRange, previousRange, sheetsCsv, timeline, type Report } from "@/lib/reports";

const empty: Report = {
  totals: { submitted: 0, auto_approved: 0, held_approval: 0, held_low_match: 0, held_wrong_sheet: 0, held_not_sheet: 0, staff_approved: 0, rejected: 0, removed: 0, named: 0, qr_launch: 0, keepsake_opens: 0, score_sum: 0, score_count: 0, wait_seconds: 0, wait_count: 0 },
  by_day: [], by_hour: [], by_weekday: [], by_character: [], by_screen: [], by_theme: [],
};

describe("report tallies", () => {
  it("files each held drawing under the reason staff saw", () => {
    expect(holdKey(true, null)).toBeNull();
    expect(holdKey(false, null)).toBe("held_approval");
    expect(holdKey(false, "outline-mismatch")).toBe("held_low_match");
    expect(holdKey(false, `${NOT_A_SHEET_REASON} (blank paper 4%)`)).toBe("held_not_sheet");
    expect(holdKey(false, "Looks like Pig, but Horse was selected.")).toBe("held_wrong_sheet");
  });
  it("turns Today, 7 days, 30 days and This year into library dates", () => {
    expect(presetRange("today", "2026-12-24")).toEqual({ from: "2026-12-24", to: "2026-12-24" });
    expect(presetRange("7d", "2026-12-24")).toEqual({ from: "2026-12-18", to: "2026-12-24" });
    expect(presetRange("30d", "2026-12-24")).toEqual({ from: "2026-11-25", to: "2026-12-24" });
    expect(presetRange("year", "2026-12-24")).toEqual({ from: "2026-01-01", to: "2026-12-24" });
  });
  it("compares with the same number of days just before", () => {
    expect(previousRange("2026-12-18", "2026-12-24")).toEqual({ from: "2026-12-11", to: "2026-12-17" });
    expect(percentChange(30, 20)).toBe(50);
    expect(percentChange(5, 0)).toBeNull();
  });
  it("keeps custom dates in order, out of the future and within the limit", () => {
    expect(clampRange("2026-12-20", "2026-12-01", "2026-12-24")).toEqual({ from: "2026-12-01", to: "2026-12-20" });
    expect(clampRange("2026-12-01", "2027-03-01", "2026-12-24")).toEqual({ from: "2026-12-01", to: "2026-12-24" });
    expect(clampRange("2020-01-01", "2026-12-24", "2026-12-24").from).toBe("2024-10-16");
  });
  it("shows quiet days as zero and groups long periods by month", () => {
    const days = [{ day: "2026-12-02", submitted: 4, auto_approved: 4, held: 0, staff_approved: 0, rejected: 0, removed: 0, named: 0, qr_launch: 0, keepsake_opens: 0 }];
    expect(timeline(days, "2026-12-01", "2026-12-03").map((d) => d.submitted)).toEqual([0, 4, 0]);
    const year = timeline(days, "2026-01-01", "2026-12-31");
    expect(year).toHaveLength(12);
    expect(year[11]?.submitted).toBe(4);
  });
  it("exports one row per day and per sheet, with only counts", () => {
    const report: Report = { ...empty, by_character: [{ id: "c-fox", submitted: 3, auto_approved: 2, held: 1, rejected: 0, score_sum: 1.5, score_count: 3 }] };
    expect(dailyCsv(report, "2026-12-01", "2026-12-02").trim().split("\r\n")).toHaveLength(3);
    expect(sheetsCsv(report, () => 'Fox, "Red"').trim().split("\r\n")[1]).toBe('"Fox, ""Red""",3,2,1,0,50');
  });
});
