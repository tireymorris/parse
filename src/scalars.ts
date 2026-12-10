import { mismatchError } from "./errors.ts";
import type { Parser, Validator } from "./types.ts";

export function parseAs<T>(isT: Validator<T>, expected?: string): Parser<T> {
  return (value) => {
    if (!isT(value)) {
      throw mismatchError(value, expected === undefined ? [] : [expected]);
    }

    return value;
  };
}

export function parseLiteral<
  const T extends string | number | boolean | bigint | null | undefined,
>(expected: T): Parser<T> {
  return parseAs(
    (value): value is T => Object.is(value, expected),
    literalName(expected),
  );
}

function literalName(
  value: string | number | boolean | bigint | null | undefined,
): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  return String(value);
}

export const parseString = () => parseAs(isString, "string");
export const parseNumber = () => parseAs(isNumber, "number");
export const parseBoolean = () => parseAs(isBoolean, "boolean");
export const parseUndefined = () => parseAs(isUndefined, "undefined");

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && !Number.isNaN(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function isUndefined(value: unknown): value is undefined {
  return value === undefined;
}
