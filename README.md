# @tireymorris/parse

Small parser combinators for validating `unknown` values at runtime. No dependencies.

```bash
npm install @tireymorris/parse
```

A `Parser<T>` is a function that takes an `unknown` value and returns it as `T`, or throws.

```ts
import parse from "@tireymorris/parse";

const parseModel = parse.object({
  name: parse.string(),
  size: parse.number(),
  tags: parse.arrayOf(parse.string()),
});

const model = parseModel(await response.json());
// { name: string; size: number; tags: string[] }
```

## Parsers

- `parse.string()`, `parse.number()`, `parse.boolean()` accept a value of that type.
- `parse.as(isT, expected?)` builds a parser from a type guard. `expected` names the type in error messages.
- `parse.arrayOf(parser)` parses every item of an array.
- `parse.object(shape)` parses an object field by field and returns only the fields in `shape`.
- `parse.property(name, parser)` parses one property of an object and returns its value.
- `parse.map(parser, fn)` transforms a parsed value.

## Errors

Every parser throws a `ParseError` when the value does not match. The message says where the value was, what was expected, and what was received:

```ts
parseModel({ name: "gpt", size: 4, tags: ["a", 1] });
// ParseError: Invalid value at tags[1]: expected string, received number
```

`ParseError` is a plain `Error` named `"ParseError"`; check for one with `isParseError(error)`. It also carries the location as `path` (`["tags", 1]`) and the rest as `reason` (`"expected string, received number"`). When a `parse.map` function or a custom parser throws inside an object or array, its error is wrapped in a `ParseError` that adds the path and keeps the original as `cause`.
