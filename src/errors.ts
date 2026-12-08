import type { ParseError, Parser, PathSegment } from "./types.ts";

const mismatches = new WeakSet<ParseError>();

export function isParseError(error: unknown): error is ParseError {
  return (
    error instanceof Error &&
    error.name === "ParseError" &&
    "reason" in error &&
    typeof error.reason === "string" &&
    "path" in error &&
    Array.isArray(error.path) &&
    "expected" in error &&
    Array.isArray(error.expected)
  );
}

export function toParseError(error: unknown): ParseError {
  if (isParseError(error)) return error;
  const reason =
    error instanceof Error ? error.message || error.name : String(error);
  return parseError(reason, [], error);
}

export function parseError(
  reason: string,
  path: readonly PathSegment[] = [],
  cause?: unknown,
  expected: readonly string[] = [],
): ParseError {
  const location = path.length === 0 ? "" : ` at ${formatPath(path)}`;
  const error = new Error(`Invalid value${location}: ${reason}`, { cause });
  return Object.assign(error, { name: "ParseError", reason, path, expected });
}

export function mismatchError(
  value: unknown,
  expected: readonly string[] = [],
): ParseError {
  const received = `received ${typeName(value)}`;
  const reason =
    expected.length === 0
      ? received
      : `expected ${joinAlternatives(expected)}, ${received}`;
  const error = parseError(reason, [], undefined, expected);
  mismatches.add(error);
  return error;
}

export function isMismatch(error: ParseError): boolean {
  return mismatches.has(error);
}

export function parseAt<T>(
  segment: PathSegment,
  parseValue: Parser<T>,
  read: () => unknown,
): T {
  try {
    return parseValue(read());
  } catch (error) {
    const inner = toParseError(error);
    throw parseError(
      inner.reason,
      [segment, ...inner.path],
      inner.cause,
      inner.expected,
    );
  }
}

function formatPath(path: readonly PathSegment[]): string {
  return path
    .map((segment, index) => {
      if (typeof segment === "number") return `[${segment}]`;
      if (!/^[A-Za-z_$][\w$]*$/.test(segment)) {
        return `[${JSON.stringify(segment)}]`;
      }
      return index === 0 ? segment : `.${segment}`;
    })
    .join("");
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Number.isNaN(value)) return "NaN";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function joinAlternatives(names: readonly string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}
