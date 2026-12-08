import { mismatchError, parseAt, parseError } from "./errors.ts";
import type { ParsedShape, Parser, ParserShape } from "./types.ts";

export function parseObject<const Shape extends ParserShape>(
  shape: Shape,
): Parser<ParsedShape<Shape>> {
  return (value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw mismatchError(value, ["object"]);
    }

    const parsed: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      Object.defineProperty(parsed, key, {
        value: parseAt(key, shape[key]!, () => ownValue(value, key)),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }

    return parsed as ParsedShape<Shape>;
  };
}

export function parseArrayOf<T>(parseT: Parser<T>): Parser<T[]> {
  return (value) => {
    if (!Array.isArray(value)) {
      throw mismatchError(value, ["array"]);
    }

    return Array.from(value, (item, index) =>
      parseAt(index, parseT, () => item),
    );
  };
}

export function parseProperty<T>(
  property: string,
  parseValue: Parser<T>,
): Parser<T> {
  return (value) => {
    if (typeof value !== "object" || value === null) {
      throw mismatchError(value, ["object"]);
    }
    if (!Object.hasOwn(value, property)) {
      throw parseError("missing property", [property]);
    }

    return parseAt(property, parseValue, () => Reflect.get(value, property));
  };
}

function ownValue(value: object, key: string): unknown {
  return Object.hasOwn(value, key) ? Reflect.get(value, key) : undefined;
}
