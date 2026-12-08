import { describe, expect, test } from "bun:test";
import {
  parseAs,
  parseBoolean,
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
