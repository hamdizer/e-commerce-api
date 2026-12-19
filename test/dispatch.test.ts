import { describe, expect, it } from "vitest";
import { nextDispatchDate } from "../src/lib/dispatch";

const XMAS = [
  "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28",
  "2026-12-31", "2027-01-01", "2027-01-02",
];

describe("nextDispatchDate (Part 2)", () => {
  it("same day when approved on a weekday morning (winter, GMT)", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"))).toBe("2027-01-11");
  });
  it("next day when approved in the afternoon", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:30:00Z"))).toBe("2027-01-12");
  });
  it("uses UK summer time and treats exactly noon as afternoon", () => {
    expect(nextDispatchDate(new Date("2027-07-12T10:59:00Z"))).toBe("2027-07-12");
    expect(nextDispatchDate(new Date("2027-07-12T11:00:00Z"))).toBe("2027-07-13");
  });
  it("Friday afternoon goes out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-18");
  });
  it("weekend approvals go out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-16T09:00:00Z"))).toBe("2027-01-18");
  });
  it("skips closure dates", () => {
    expect(nextDispatchDate(new Date("2026-12-22T13:00:00Z"), XMAS)).toBe("2026-12-29");
  });
  // Add your own tests below (summer time, exactly 12:00, ...).
   it("uses UK summer time for same-day dispatch", () => {
    expect(nextDispatchDate(new Date("2027-07-12T10:59:00Z"))).toBe("2027-07-12");
  });
  it("treats exactly 12:00 UK time as afternoon", () => {
    expect(nextDispatchDate(new Date("2027-07-12T11:00:00Z"))).toBe("2027-07-13");
  });
  it("skips a closure that falls on the otherwise next dispatch day", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:00:00Z"), ["2027-01-12"])).toBe(
      "2027-01-13",
    );
  });
});
