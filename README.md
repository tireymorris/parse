# @tireymorris/parse

Small parser combinators for validating `unknown` values at runtime. No dependencies, ESM only.

```bash
npm install @tireymorris/parse
```

```ts
import parse from "@tireymorris/parse";

const parseModel = parse.object({
  name: parse.string(),
  size: parse.number(),
  tags: parse.arrayOf(parse.string()),
  owner: parse.optional(parse.string()),
});

const model = parseModel(await response.json());
// { name: string; size: number; tags: string[]; owner: string | undefined }
```

A `Parser<T>` is a function that takes an `unknown` value and returns it as `T`, or throws a `ParseError`. Parsers are plain functions, so you can write your own and pass it anywhere a parser is expected.

## API

The package exports one object, `parse`, as both the default and a named export.

### Values

| Parser | Accepts |
| --- | --- |
| `parse.string()` | a string |
| `parse.number()` | a number other than `NaN` |
| `parse.boolean()` | a boolean |
| `parse.literal(value)` | exactly `value` — a string, number, boolean, bigint, `null` or `undefined` — compared with `Object.is` |
| `parse.as(isT, expected?)` | any value the type guard `isT` accepts; `expected` names the type in error messages |

```ts
const isDate = (value: unknown): value is Date => value instanceof Date;
const parseDate = parse.as(isDate, "Date");
```

`parse.literal` narrows to the exact value, so it can discriminate objects and express nullable fields:

```ts
const parseShape = parse.or(
  parse.object({ kind: parse.literal("circle"), radius: parse.number() }),
  parse.object({ kind: parse.literal("square"), side: parse.number() }),
);
const parseName = parse.or(parse.string(), parse.literal(null)); // Parser<string | null>
```

### Collections

| Parser | Behaviour |
| --- | --- |
| `parse.arrayOf(parser)` | parses every item of an array, including the holes of a sparse one |
| `parse.object(shape)` | parses a non-array object field by field and returns only the fields in `shape`; a missing field is parsed as `undefined` |
| `parse.property(name, parser)` | parses one property of an object and returns its value; the property must exist |

Both `object` and `property` read own properties only, never inherited ones.

```ts
const parseItems = parse.property("items", parse.arrayOf(parseModel));
const models = parseItems({ items: [], total: 0 }); // the array, not the wrapper
```

### Combinators

| Parser | Behaviour |
| --- | --- |
| `parse.optional(parser)` | accepts `undefined` (so an object field may be missing), otherwise uses `parser`; `null` is not accepted |
| `parse.or(...parsers)` | tries each parser in order and returns the first result |
| `parse.map(parser, fn)` | parses, then transforms the result with `fn` |

```ts
const parseId = parse.or(parse.string(), parse.number()); // Parser<string | number>
const parseCreated = parse.map(parse.string(), (text) => new Date(text)); // Parser<Date>
```

An optional field is typed `T | undefined` and is always present on the result.

## Errors

A failed parse throws a `ParseError`: a regular `Error` with `name` set to `"ParseError"`. Its message says where the value was, what was expected, and what was received.

```ts
try {
  parseModel({ name: "m", size: 4, tags: ["a", 1] });
} catch (error) {
  if (parse.isError(error)) {
    error.message; // "Invalid value at tags[1]: expected string, received number"
    error.path; // ["tags", 1]
    error.reason; // "expected string, received number"
    error.expected; // ["string"]
  }
}
```

| Field | Contents |
| --- | --- |
| `path` | keys and indexes leading to the failing value; empty at the root |
| `reason` | the message without the location |
| `expected` | names of the accepted types; empty when unknown |
| `cause` | the original error, when a `map` function or custom parser threw |

`parse.isError(error)` tells a `ParseError` from any other error.

When no parser in `parse.or` accepts a value, the error lists every expected type (`expected string or number, received boolean`). If one of them got inside the value before failing, its more specific error is reported instead.

An error thrown by a `parse.map` function, or by a custom parser inside an object, array, `or` or `optional`, is wrapped in a `ParseError` with its message as the `reason`. A custom parser called directly throws whatever it throws.

## Types

```ts
import type { Parser, ParseError, Validator } from "@tireymorris/parse";
```

| Type | Meaning |
| --- | --- |
| `Parser<T>` | `(value: unknown) => T` |
| `Validator<T>` | a type guard, `(value: unknown) => value is T` |
| `ParseError` | `Error` with `reason`, `path` and `expected` |
| `PathSegment` | `string \| number` |
| `ParserShape`, `ParsedShape<Shape>` | the argument and result types of `parse.object` |
