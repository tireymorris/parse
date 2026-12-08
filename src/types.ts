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
  readonly expected: readonly string[];
};
