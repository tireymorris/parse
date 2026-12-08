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
- `parse.as(isT)` builds a parser from a type guard.
- `parse.arrayOf(parser)` parses every item of an array.
- `parse.object(shape)` parses an object field by field and returns only the fields in `shape`.
- `parse.property(name, parser)` parses one property of an object and returns its value.
- `parse.map(parser, fn)` transforms a parsed value.

Every parser throws an `Error` when the value does not match.
