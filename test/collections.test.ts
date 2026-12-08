import { describe, expect, test } from "bun:test";
import {
  parseArrayOf,
  parseObject,
  parseProperty,
} from "../src/collections.ts";
import { parseString } from "../src/scalars.ts";

describe("parse.arrayOf", () => {
  const parseStringArray = parseArrayOf(parseString());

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
  test("validates the holes of a sparse array", () => {
    expect(() => parseStringArray(new Array(2))).toThrow(
      "Invalid value at [0]: expected string, received undefined",
    );
  });
});

describe("parse.property", () => {
  const parseValues = parseProperty("values", parseArrayOf(parseString()));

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

  test("ignores inherited properties", () => {
    const parseToString = parseProperty("toString", (value) => typeof value);
    expect(() => parseToString({})).toThrow(
      "Invalid value at toString: missing property",
    );
  });

  test("points at the path inside the property that failed", () => {
    expect(() => parseValues({ values: ["a", 1] })).toThrow(
      "Invalid value at values[1]: expected string, received number",
    );
  });
});

describe("parse.object", () => {
  const parseRecord = parseObject({
    name: parseString(),
    tags: parseArrayOf(parseString()),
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
    const parseCatalog = parseObject({ models: parseArrayOf(parseRecord) });
    const catalog = { models: [{ name: "model", tags: ["tools", 7] }] };
    expect(() => parseCatalog(catalog)).toThrow(
      "Invalid value at models[0].tags[1]: expected string, received number",
    );
  });

  test("ignores inherited properties", () => {
    const parseMethods = parseObject({
      toString: (value: unknown) => typeof value,
    });
    expect(parseMethods({})).toEqual({ toString: "undefined" });
  });

  test("stores a __proto__ field without changing the prototype", () => {
    const shape = Object.fromEntries([["__proto__", parseString()]]);
    const parsed = parseObject(shape)(JSON.parse('{"__proto__":"x"}'));
    expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
    expect(Object.getOwnPropertyDescriptor(parsed, "__proto__")?.value).toBe(
      "x",
    );
  });

  test("locates a field whose getter throws", () => {
    const hostile = {
      name: "model",
      get tags(): never {
        throw new Error("no access");
      },
    };
    expect(() => parseRecord(hostile)).toThrow(
      "Invalid value at tags: no access",
    );
    expect(() => parseProperty("tags", parseString())(hostile)).toThrow(
      "Invalid value at tags: no access",
    );
  });

  test("quotes field names that are not identifiers", () => {
    const parseHeaders = parseObject({ "content-type": parseString() });
    expect(() => parseHeaders({})).toThrow(
      'Invalid value at ["content-type"]: expected string, received undefined',
    );
  });
});
