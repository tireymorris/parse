import { describe, expect, test } from "bun:test";
import parse, { isParseError } from "../src/index.ts";

const parseString = parse.string();

describe("parse.string", () => {
  test("returns a value that passes its validator", () => {
    expect(parseString("hello")).toBe("hello");
  });

  test("says what it expected and what it received", () => {
    expect(() => parseString(42)).toThrow(
      "Invalid value: expected string, received number",
    );
  });
});

describe("scalar parsers", () => {
  test("parses numbers and booleans", () => {
    expect(parse.number()(42)).toBe(42);
    expect(parse.boolean()(true)).toBe(true);
  });

  test("name the expected type and describe null and arrays precisely", () => {
    expect(() => parse.number()(null)).toThrow(
      "Invalid value: expected number, received null",
    );
    expect(() => parse.boolean()([])).toThrow(
      "Invalid value: expected boolean, received array",
    );
  });
});

describe("parse.as", () => {
  const isDate = (value: unknown): value is Date => value instanceof Date;

  test("reports what it received when the guard has no description", () => {
    expect(() => parse.as(isDate)("today")).toThrow(
      "Invalid value: received string",
    );
  });

  test("names the expected type when given a description", () => {
    expect(() => parse.as(isDate, "Date")("today")).toThrow(
      "Invalid value: expected Date, received string",
    );
  });
});

describe("parse.map", () => {
  test("transforms a parsed value and composes with array parsing", () => {
    const parseStringLength = parse.map(parseString, (value) => value.length);
    expect(parse.arrayOf(parseStringLength)(["hi", "hello"])).toEqual([2, 5]);
    expect(() => parseStringLength(42)).toThrow(
      "Invalid value: expected string, received number",
    );
  });
});

describe("parse.arrayOf", () => {
  const parseStringArray = parse.arrayOf(parseString);

  test("returns an array when every item passes its parser", () => {
    expect(parseStringArray(["hello", "world"])).toEqual(["hello", "world"]);
  });

  test("says it expected an array when the value is not one", () => {
    expect(() => parseStringArray("hello")).toThrow(
      "Invalid value: expected array, received string",
    );
  });

  test("points at the index of the item that failed", () => {
    expect(() => parseStringArray(["hello", 42])).toThrow(
      "Invalid value at [1]: expected string, received number",
    );
  });
});

describe("parse.property", () => {
  const parseValues = parse.property("values", parse.arrayOf(parseString));

  test("parses a property using its composed parser", () => {
    expect(parseValues({ values: ["hello"] })).toEqual(["hello"]);
  });

  test("says it expected an object when the value is not one", () => {
    expect(() => parseValues(null)).toThrow(
      "Invalid value: expected object, received null",
    );
  });

  test("says when the property is missing", () => {
    expect(() => parseValues({})).toThrow(
      "Invalid value at values: missing property",
    );
  });

  test("points at the path inside the property that failed", () => {
    expect(() => parseValues({ values: ["a", 1] })).toThrow(
      "Invalid value at values[1]: expected string, received number",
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

  test("says it expected an object when the value is not one", () => {
    expect(() => parseRecord(null)).toThrow(
      "Invalid value: expected object, received null",
    );
    expect(() => parseRecord(["model"])).toThrow(
      "Invalid value: expected object, received array",
    );
  });

  test("names the field that failed", () => {
    expect(() => parseRecord({ name: 42, tags: ["tools"] })).toThrow(
      "Invalid value at name: expected string, received number",
    );
    expect(() => parseRecord({ name: "model" })).toThrow(
      "Invalid value at tags: expected array, received undefined",
    );
  });

  test("builds a full path through nested objects and arrays", () => {
    const parseCatalog = parse.object({ models: parse.arrayOf(parseRecord) });
    const catalog = { models: [{ name: "model", tags: ["tools", 7] }] };
    expect(() => parseCatalog(catalog)).toThrow(
      "Invalid value at models[0].tags[1]: expected string, received number",
    );
  });

  test("quotes field names that are not identifiers", () => {
    const parseHeaders = parse.object({ "content-type": parseString });
    expect(() => parseHeaders({})).toThrow(
      'Invalid value at ["content-type"]: expected string, received undefined',
    );
  });
});

describe("parse errors", () => {
  test("exposes the path and reason of the failure", () => {
    const parseTags = parse.object({ tags: parse.arrayOf(parseString) });
    const error = catchError(() => parseTags({ tags: ["a", 1] }));
    expect(isParseError(error)).toBe(true);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: "ParseError",
      path: ["tags", 1],
      reason: "expected string, received number",
    });
  });

  test("keeps the location and cause when a mapper throws", () => {
    const failure = new RangeError("not a port");
    const parsePort = parse.map(parse.number(), () => {
      throw failure;
    });
    const parseServer = parse.object({ port: parsePort });
    const error = catchError(() => parseServer({ port: 1 }));
    expect(isParseError(failure)).toBe(false);
    expect(error).toMatchObject({
      message: "Invalid value at port: not a port",
      cause: failure,
    });
  });
});

function catchError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the parser to throw");
}
