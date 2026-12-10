import { describe, expect, test } from "bun:test";
import parse from "../src/index.ts";
import { catchError } from "./helpers.ts";

describe("package exports", () => {
  test("exposes only the parse object", async () => {
    const exports = await import("../src/index.ts");
    expect(Object.keys(exports).sort()).toEqual(["default", "parse"]);
    expect(exports.parse).toBe(exports.default);
  });

  test("offers every parser and the error guard on parse", () => {
    expect(Object.keys(parse).sort()).toEqual([
      "arrayOf",
      "as",
      "boolean",
      "isError",
      "literal",
      "map",
      "number",
      "object",
      "optional",
      "or",
      "property",
      "string",
    ]);
  });

  test("recognises its own errors with parse.isError", () => {
    const error = catchError(() => parse.string()(42));
    expect(parse.isError(error)).toBe(true);
    expect(parse.isError(new Error("other"))).toBe(false);
  });
});

describe("inferred types", () => {
  test("or and optional fields carry their member types", () => {
    const parseUser = parse.object({
      id: parse.or(parse.string(), parse.number()),
      nick: parse.optional(parse.string()),
    });
    const user = parseUser({ id: 1 });

    const id: string | number = user.id;
    const nick: string | undefined = user.nick;
    // @ts-expect-error id may be a number
    const narrowedId: string = user.id;
    // @ts-expect-error nick may be undefined
    const narrowedNick: string = user.nick;

    void [narrowedId, narrowedNick];

    expect([id, nick]).toEqual([1, undefined]);
  });

  test("literal fields carry their literal types", () => {
    const parseShape = parse.object({
      kind: parse.literal("circle"),
      radius: parse.number(),
    });
    const shape = parseShape({ kind: "circle", radius: 1 });

    const kind: "circle" = shape.kind;
    // @ts-expect-error kind is exactly "circle"
    const otherKind: "square" = shape.kind;
    void otherKind;

    const parseVersion = parse.or(parse.literal(1), parse.literal(2));
    const version: 1 | 2 = parseVersion(2);

    expect([kind, version]).toEqual(["circle", 2]);
  });
});
