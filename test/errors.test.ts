import { describe, expect, test } from "bun:test";
import { isParseError } from "../src/errors.ts";
import { parseArrayOf, parseObject } from "../src/collections.ts";
import { mapParser } from "../src/combinators.ts";
import { parseNumber, parseString } from "../src/scalars.ts";
import { catchError } from "./helpers.ts";

describe("parse errors", () => {
  test("exposes the path and reason of the failure", () => {
    const parseTags = parseObject({ tags: parseArrayOf(parseString()) });
    const error = catchError(() => parseTags({ tags: ["a", 1] }));
    expect(isParseError(error)).toBe(true);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: "ParseError",
      path: ["tags", 1],
      reason: "expected string, received number",
    });
  });

  test("keeps the expected types when the failure is nested", () => {
    const parseTags = parseObject({ tags: parseArrayOf(parseString()) });
    expect(catchError(() => parseTags({ tags: [1] }))).toMatchObject({
      path: ["tags", 0],
      expected: ["string"],
    });
  });

  test("gives a reason when a custom parser throws without a message", () => {
    const parseItems = parseArrayOf(() => {
      throw new TypeError();
    });
    expect(() => parseItems([1])).toThrow("Invalid value at [0]: TypeError");
  });

  test("does not mistake another error named ParseError for its own", () => {
    const foreign = Object.assign(new Error("boom"), { name: "ParseError" });
    expect(isParseError(foreign)).toBe(false);

    const parseItems = parseArrayOf(() => {
      throw foreign;
    });
    expect(catchError(() => parseItems([1]))).toMatchObject({
      message: "Invalid value at [0]: boom",
      cause: foreign,
    });
  });

  test("keeps the location and cause when a mapper throws", () => {
    const failure = new RangeError("not a port");
    const parsePort = mapParser(parseNumber(), () => {
      throw failure;
    });
    const parseServer = parseObject({ port: parsePort });
    const error = catchError(() => parseServer({ port: 1 }));
    expect(isParseError(failure)).toBe(false);
    expect(error).toMatchObject({
      message: "Invalid value at port: not a port",
      cause: failure,
    });
  });
});
