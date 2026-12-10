import { describe, expect, test } from "bun:test";
import { mapParser, parseOptional, parseOr } from "../src/combinators.ts";
import { parseArrayOf, parseObject } from "../src/collections.ts";
import { isParseError } from "../src/errors.ts";
import {
  parseAs,
  parseBoolean,
  parseLiteral,
  parseNumber,
  parseString,
} from "../src/scalars.ts";
import { catchError } from "./helpers.ts";

describe("parse.map", () => {
  test("transforms a parsed value and composes with array parsing", () => {
    const parseStringLength = mapParser(parseString(), (value) => value.length);
    expect(parseArrayOf(parseStringLength)(["hi", "hello"])).toEqual([2, 5]);
    expect(() => parseStringLength(42)).toThrow(
      "Invalid value: expected string, received number",
    );
  });

  test("reports a throwing mapper as a parse error with its cause", () => {
    const failure = new RangeError("not a port");
    const parsePort = mapParser(parseNumber(), () => {
      throw failure;
    });
    const error = catchError(() => parsePort(1));
    expect(isParseError(error)).toBe(true);
    expect(error).toMatchObject({
      message: "Invalid value: not a port",
      cause: failure,
    });
  });
});

describe("parse.or", () => {
  const parseId = parseOr(parseString(), parseNumber());

  test("returns the result of the first parser that accepts the value", () => {
    expect(parseId("abc")).toBe("abc");
    expect(parseId(7)).toBe(7);
  });

  test("uses the earliest matching parser when several accept", () => {
    const parseLength = mapParser(parseString(), (value) => value.length);
    expect(parseOr(parseLength, parseString())("abc")).toBe(3);
  });

  test("lists every expected literal when no literal accepts", () => {
    expect(() =>
      parseOr(parseLiteral("a"), parseLiteral("b"))("c"),
    ).toThrow('Invalid value: expected "a" or "b", received string');
  });

  test("lists every expected type when no parser accepts", () => {
    expect(() => parseId(true)).toThrow(
      "Invalid value: expected string or number, received boolean",
    );
    expect(() => parseOr(parseId, parseBoolean())(null)).toThrow(
      "Invalid value: expected string, number or boolean, received null",
    );
  });

  test("does not name only some of the types it accepts", () => {
    const isDate = (value: unknown): value is Date => value instanceof Date;
    const parseWhen = parseOr(parseAs(isDate), parseString());
    expect(() => parseWhen(42)).toThrow("Invalid value: received number");
  });

  test("lists a type once when alternatives share it", () => {
    const parseEither = parseOr(
      parseOptional(parseString()),
      parseOptional(parseNumber()),
    );
    expect(() => parseEither(null)).toThrow(
      "Invalid value: expected string, undefined or number, received null",
    );
  });

  test("reports the failure from the parser that got furthest", () => {
    const parseTagged = parseOr(
      parseString(),
      parseObject({ tags: parseArrayOf(parseString()) }),
    );
    expect(() => parseTagged({ tags: ["a", 1] })).toThrow(
      "Invalid value at tags[1]: expected string, received number",
    );
  });

  test("locates a failed alternative inside its container", () => {
    expect(() => parseArrayOf(parseId)(["a", null])).toThrow(
      "Invalid value at [1]: expected string or number, received null",
    );
  });
});

describe("parse.optional", () => {
  const parseNickname = parseOptional(parseString());

  test("returns undefined for undefined and parses anything else", () => {
    expect(parseNickname(undefined)).toBeUndefined();
    expect(parseNickname("ty")).toBe("ty");
  });

  test("lets an object field be missing", () => {
    const parseUser = parseObject({ name: parseString(), nick: parseNickname });
    expect(parseUser({ name: "ty" })).toEqual({ name: "ty", nick: undefined });
  });

  test("does not accept null", () => {
    expect(() => parseNickname(null)).toThrow(
      "Invalid value: expected string or undefined, received null",
    );
  });

  test("reports why a mapper rejected a present value", () => {
    const parsePort = parseOptional(
      mapParser(parseNumber(), () => {
        throw new RangeError("not a port");
      }),
    );
    expect(() => parsePort(1)).toThrow("Invalid value: not a port");
  });

  test("reports a parser that throws undefined", () => {
    const parseNothing = parseOptional(() => {
      throw undefined;
    });
    expect(() => parseNothing(1)).toThrow("Invalid value: undefined");
  });

  test("reports where a present value failed", () => {
    const parseTags = parseOptional(parseArrayOf(parseString()));
    expect(() => parseObject({ tags: parseTags })({ tags: [1] })).toThrow(
      "Invalid value at tags[0]: expected string, received number",
    );
  });
});
