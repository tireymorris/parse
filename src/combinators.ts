import { isMismatch, mismatchError, toParseError } from "./errors.ts";
import { parseUndefined } from "./scalars.ts";
import type { ParseError, Parser } from "./types.ts";

export function mapParser<T, U>(
  parseValue: Parser<T>,
  map: (value: T) => U,
): Parser<U> {
  return (value) => {
    const parsed = parseValue(value);
    try {
      return map(parsed);
    } catch (error) {
      throw toParseError(error);
    }
  };
}

export function parseOr<const Parsers extends readonly Parser<unknown>[]>(
  ...parsers: Parsers
): Parser<ReturnType<Parsers[number]>> {
  return (value) => {
    const errors: unknown[] = [];
    for (const parseMember of parsers) {
      try {
        return parseMember(value) as ReturnType<Parsers[number]>;
      } catch (error) {
        errors.push(error);
      }
    }

    throw alternativesError(value, errors);
  };
}

export function parseOptional<T>(parseValue: Parser<T>): Parser<T | undefined> {
  const parseEither = parseOr(parseValue, parseUndefined());
  return (value) => (value === undefined ? undefined : parseEither(value));
}

function alternativesError(
  value: unknown,
  failures: readonly unknown[],
): ParseError {
  const errors = failures.map(toParseError);
  const furthest = errors.reduce<ParseError | undefined>(
    (best, error) =>
      error.path.length > (best?.path.length ?? 0) ? error : best,
    undefined,
  );
  if (furthest !== undefined) return furthest;

  const rejected = errors.find((error) => !isMismatch(error));
  if (rejected !== undefined) return rejected;

  const expected = errors.map((error) => error.expected);
  const allNamed = expected.every((names) => names.length > 0);
  return mismatchError(value, allNamed ? [...new Set(expected.flat())] : []);
}
