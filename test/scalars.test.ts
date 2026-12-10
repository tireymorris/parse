import { describe, expect, test } from "bun:test";
import {
  parseAs,
  parseBoolean,
  parseLiteral,
  parseNumber,
  parseString,
} from "../src/scalars.ts";

describe("parse.string", () => {
  test("returns a value that passes its validator", () => {
    expect(parseString()("hello")).toBe("hello");
  });

  test("says what it expected and what it received", () => {
    expect(() => parseString()(42)).toThrow(
      "Invalid value: expected string, received number",
    );
  });
});

describe("parse.literal", () => {
  test("returns the exact value, narrowed to its literal type", () => {
    const parseStatus = parseLiteral("active");
    const status: "active" = parseStatus("active");
    expect(status).toBe("active");
  });

  test("rejects a different value, naming the expected literal", () => {
    expect(() => parseLiteral("active")("paused")).toThrow(
      'Invalid value: expected "active", received string',
    );
  });

  test("supports number, boolean, bigint, null and undefined literals", () => {
    expect(parseLiteral(42)(42)).toBe(42);
    expect(() => parseLiteral(42)("42")).toThrow(
      "Invalid value: expected 42, received string",
    );
    expect(parseLiteral(true)(true)).toBe(true);
    expect(parseLiteral(10n)(10n)).toBe(10n);
    expect(() => parseLiteral(10n)(10)).toThrow(
      "Invalid value: expected 10n, received number",
    );
    expect(parseLiteral(null)(null)).toBeNull();
    expect(() => parseLiteral(null)(undefined)).toThrow(
      "Invalid value: expected null, received undefined",
    );
    expect(parseLiteral(undefined)(undefined)).toBeUndefined();
  });

  test("matches by SameValue: NaN matches NaN, but -0 does not match 0", () => {
    expect(Number.isNaN(parseLiteral(NaN)(NaN))).toBe(true);
    expect(() => parseLiteral(0)(-0)).toThrow(
      "Invalid value: expected 0, received number",
    );
  });
});

describe("scalar parsers", () => {
  test("parses numbers and booleans", () => {
    expect(parseNumber()(42)).toBe(42);
    expect(parseBoolean()(true)).toBe(true);
  });

  test("name the expected type and describe null and arrays precisely", () => {
    expect(() => parseNumber()(null)).toThrow(
      "Invalid value: expected number, received null",
    );
    expect(() => parseBoolean()([])).toThrow(
      "Invalid value: expected boolean, received array",
    );
  });
});

describe("parse.number", () => {
  test("rejects NaN", () => {
    expect(() => parseNumber()(NaN)).toThrow(
      "Invalid value: expected number, received NaN",
    );
  });
});

describe("parse.as", () => {
  const isDate = (value: unknown): value is Date => value instanceof Date;

  test("reports what it received when the guard has no description", () => {
    expect(() => parseAs(isDate)("today")).toThrow(
      "Invalid value: received string",
    );
  });

  test("names the expected type when given a description", () => {
    expect(() => parseAs(isDate, "Date")("today")).toThrow(
      "Invalid value: expected Date, received string",
    );
  });
});
