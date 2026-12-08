import { parseArrayOf, parseObject, parseProperty } from "./collections.ts";
import { mapParser, parseOptional, parseOr } from "./combinators.ts";
import { isParseError } from "./errors.ts";
import {
  parseAs,
  parseBoolean,
  parseNumber,
  parseString,
} from "./scalars.ts";

export const parse = {
  string: parseString,
  number: parseNumber,
  boolean: parseBoolean,
  as: parseAs,
  map: mapParser,
  arrayOf: parseArrayOf,
  object: parseObject,
  property: parseProperty,
  or: parseOr,
  optional: parseOptional,
  isError: isParseError,
};

export default parse;

export type {
  ParsedShape,
  ParseError,
  Parser,
  ParserShape,
  PathSegment,
  Validator,
} from "./types.ts";
