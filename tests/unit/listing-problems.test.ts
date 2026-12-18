import { describe, expect, it } from "vitest";
import { listingQueryProblems, parseListingQuery } from "@/lib/catalog/query";

describe("listingQueryProblems (WZ-4 UX-14)", () => {
  it("is empty for valid whole euros, for no prices and for empty fields", () => {
    expect(listingQueryProblems({ min: "25", max: "100" })).toEqual([]);
    expect(listingQueryProblems({})).toEqual([]);
    expect(listingQueryProblems({ min: "", max: "  " })).toEqual([]);
    expect(listingQueryProblems({ min: "50", max: "50" })).toEqual([]);
  });

  it("flags text and decimals as ignored", () => {
    expect(listingQueryProblems({ min: "abc" })).toEqual(["min"]);
    expect(listingQueryProblems({ max: "2.5" })).toEqual(["max"]);
    expect(listingQueryProblems({ min: "2,5", max: "x" })).toEqual(["min", "max"]);
    expect(listingQueryProblems({ min: "-5" })).toEqual(["min"]);
    expect(listingQueryProblems({ max: "1234567" })).toEqual(["max"]);
  });

  it("flags a minimum above the maximum", () => {
    expect(listingQueryProblems({ min: "50", max: "10" })).toEqual(["range"]);
  });

  it("does not report a range when one side was ignored", () => {
    expect(listingQueryProblems({ min: "abc", max: "10" })).toEqual(["min"]);
  });

  it("reads the first value of a repeated parameter, as parseListingQuery does", () => {
    expect(listingQueryProblems({ min: ["abc", "5"] })).toEqual(["min"]);
  });

  it("leaves the ListingQuery type and parse result unchanged", () => {
    expect(Object.keys(parseListingQuery({ min: "abc" })).sort()).toEqual(["brands", "maxPrice", "minPrice", "page", "q", "sort"]);
  });
});
