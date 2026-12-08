export type Parser<T> = (value: unknown) => T;
export type Validator<T> = (value: unknown) => value is T;
type ParserShape = Record<string, Parser<unknown>>;
type ParsedShape<Shape extends ParserShape> = {
  [Key in keyof Shape]: ReturnType<Shape[Key]>;
};

export const parse = {
  string: () => parseAs(isString),
  number: () => parseAs(isNumber),
  boolean: () => parseAs(isBoolean),
  as: parseAs,
  map: mapParser,
  arrayOf: parseArrayOf,
  object: parseObject,
  property: parseProperty,
};

export function parseAs<T>(isT: Validator<T>): Parser<T> {
  return (value) => {
    if (!isT(value)) {
      throw new Error("Invalid data");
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
      throw new Error("Invalid object data");
    }

    const parsed: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      parsed[key] = shape[key]!(Reflect.get(value, key));
    }

    return parsed as ParsedShape<Shape>;
  };
}

export function parseArrayOf<T>(parseT: Parser<T>): Parser<T[]> {
  return (value) => {
    if (!Array.isArray(value)) {
      throw new Error("Invalid array data");
    }

    try {
      return value.map(parseT);
    } catch {
      throw new Error("Invalid array data");
    }
  };
}

export function parseProperty<T>(
  property: string,
  parseValue: Parser<T>,
): Parser<T> {
  return (value) => {
    if (typeof value !== "object" || value === null || !(property in value)) {
      throw new Error(`Invalid property "${property}"`);
    }

    try {
      return parseValue(Reflect.get(value, property));
    } catch {
      throw new Error(`Invalid property "${property}"`);
    }
  };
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
