export const parse = {
  string: () => parseAs(isString, "string"),
  number: () => parseAs(isNumber, "number"),
  boolean: () => parseAs(isBoolean, "boolean"),
  as: parseAs,
  map: mapParser,
  arrayOf: parseArrayOf,
  object: parseObject,
  property: parseProperty,
};

export function parseAs<T>(isT: Validator<T>, expected?: string): Parser<T> {
  return (value) => {
    if (!isT(value)) {
      throw parseError(mismatch(value, expected));
    }

    return value;
  };
}

export function mapParser<T, U>(
  parseValue: Parser<T>,
  map: (value: T) => U,
): Parser<U> {
  return (value) => map(parseValue(value));
}

export function parseObject<const Shape extends ParserShape>(
  shape: Shape,
): Parser<ParsedShape<Shape>> {
  return (value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw parseError(mismatch(value, "object"));
    }

    const parsed: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      parsed[key] = parseAt(key, shape[key]!, Reflect.get(value, key));
    }

    return parsed as ParsedShape<Shape>;
  };
}

export function parseArrayOf<T>(parseT: Parser<T>): Parser<T[]> {
  return (value) => {
    if (!Array.isArray(value)) {
      throw parseError(mismatch(value, "array"));
    }

    return value.map((item, index) => parseAt(index, parseT, item));
  };
}

export function parseProperty<T>(
  property: string,
  parseValue: Parser<T>,
): Parser<T> {
  return (value) => {
    if (typeof value !== "object" || value === null) {
      throw parseError(mismatch(value, "object"));
    }
    if (!(property in value)) {
      throw parseError("missing property", [property]);
    }

    return parseAt(property, parseValue, Reflect.get(value, property));
  };
}

function parseAt<T>(
  segment: PathSegment,
  parseValue: Parser<T>,
  value: unknown,
): T {
  try {
    return parseValue(value);
  } catch (error) {
    if (isParseError(error)) {
      throw parseError(error.reason, [segment, ...error.path], error.cause);
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw parseError(reason, [segment], error);
  }
}

export function isParseError(error: unknown): error is ParseError {
  return error instanceof Error && error.name === "ParseError";
}

function parseError(
  reason: string,
  path: readonly PathSegment[] = [],
  cause?: unknown,
): ParseError {
  const location = path.length === 0 ? "" : ` at ${formatPath(path)}`;
  const error = new Error(`Invalid value${location}: ${reason}`, { cause });
  return Object.assign(error, { name: "ParseError", reason, path });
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

function mismatch(value: unknown, expected?: string): string {
  const received = `received ${typeName(value)}`;
  return expected === undefined
    ? received
    : `expected ${expected}, ${received}`;
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export default parse;

export type Parser<T> = (value: unknown) => T;
export type Validator<T> = (value: unknown) => value is T;
export type ParserShape = Record<string, Parser<unknown>>;
export type ParsedShape<Shape extends ParserShape> = {
  [Key in keyof Shape]: ReturnType<Shape[Key]>;
};
export type PathSegment = string | number;
export type ParseError = Error & {
  readonly reason: string;
  readonly path: readonly PathSegment[];
};
