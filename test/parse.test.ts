import { describe, expect, test } from "bun:test";
import parse from "../src/index.ts";

const parseString = parse.string();

describe("parse.string", () => {
  test("returns a value that passes its validator", () => {
    expect(parseString("hello")).toBe("hello");
  });

  test("throws when a value fails its validator", () => {
    expect(() => parseString(42)).toThrow("Invalid data");
  });
});

describe("scalar parsers", () => {
  test("parses numbers and booleans", () => {
    expect(parse.number()(42)).toBe(42);
    expect(parse.boolean()(true)).toBe(true);
  });
});

describe("parse.map", () => {
  test("transforms a parsed value and composes with array parsing", () => {
    const parseStringLength = parse.map(parseString, (value) => value.length);
    expect(parse.arrayOf(parseStringLength)(["hi", "hello"])).toEqual([2, 5]);
    expect(() => parseStringLength(42)).toThrow("Invalid data");
  });
});

describe("parse.arrayOf", () => {
  const parseStringArray = parse.arrayOf(parseString);

  test("returns an array when every item passes its parser", () => {
    expect(parseStringArray(["hello", "world"])).toEqual(["hello", "world"]);
  });

  test("throws when the value is not an array", () => {
    expect(() => parseStringArray("hello")).toThrow("Invalid array data");
  });

  test("throws when an item fails its parser", () => {
    expect(() => parseStringArray(["hello", 42])).toThrow("Invalid array data");
  });
});

describe("parse.property", () => {
  const parseValues = parse.property("values", parse.arrayOf(parseString));

  test("parses a property using its composed parser", () => {
    expect(parseValues({ values: ["hello"] })).toEqual(["hello"]);
  });

  test("throws when the value is not an object", () => {
    expect(() => parseValues(null)).toThrow('Invalid property "values"');
  });

  test("throws when the property is missing or invalid", () => {
    expect(() => parseValues({})).toThrow('Invalid property "values"');
    expect(() => parseValues({ values: [1] })).toThrow(
      'Invalid property "values"',
    );
  });
});

describe("parse.object", () => {
  const parseRecord = parse.object({
    name: parseString,
    tags: parse.arrayOf(parseString),
  });

  test("parses fields using their composed parsers", () => {
    expect(parseRecord({ name: "model", tags: ["tools"] })).toEqual({
      name: "model",
      tags: ["tools"],
    });
  });

  test("rejects non-object values", () => {
    expect(() => parseRecord(null)).toThrow("Invalid object data");
    expect(() => parseRecord(["model"])).toThrow("Invalid object data");
  });

  test("rejects invalid fields", () => {
    expect(() => parseRecord({ name: 42, tags: ["tools"] })).toThrow(
      "Invalid data",
    );
  });
});
