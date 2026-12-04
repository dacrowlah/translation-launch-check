import { describe, expect, it } from "vitest";
import { copyFitSchema } from "../../src/presentation/schemas.js";
import { testRules } from "../support/rules.js";

const ITEM = { channel: "email", field: "subject", text: "Hallo", master: "Hello" };
const asJson = (value: unknown) => JSON.stringify(value);
const parse = (input: unknown) => copyFitSchema(testRules().limits).safeParse(input);
const pathOf = (issue: { path: PropertyKey[] }): string => issue.path.join(".");
const fitPaths = (input: unknown): string[] => {
  const result = parse(input);
  const issues = result.success ? [] : result.error.issues;
  return issues.map(pathOf);
};
const textsOf = (items: { text: string }[]): string[] => items.map((item) => item.text);
const padded = (length: number) => asJson(ITEM) + " ".repeat(length - asJson(ITEM).length);

describe("copy_fit items sent as JSON strings", () => {
  it("accepts_a_json_string_as_the_same_item_as_the_object", () => {
    const parsed = parse({ items: [asJson(ITEM)] });
    expect(parsed.success && parsed.data).toEqual({ items: [ITEM] });
  });

  it("accepts_a_mixed_array_of_objects_and_strings", () => {
    const parsed = parse({ items: [ITEM, asJson({ ...ITEM, text: "Hi" })] });
    expect(parsed.success && textsOf(parsed.data.items)).toEqual(["Hallo", "Hi"]);
  });

  it.each(["channel: email | field: subject | text: Hallo", "{not json", "", "[1]", "7", "null"])(
    "rejects_the_string_%j",
    (raw) => {
      expect(fitPaths({ items: [raw] })).toEqual(["items.0"]);
    },
  );

  it("validates_the_parsed_object_like_an_object", () => {
    expect(fitPaths({ items: [asJson({ ...ITEM, text: "t".repeat(1001) })] })).toEqual([
      "items.0.text",
    ]);
  });

  it("rejects_a_json_string_missing_a_key", () => {
    expect(fitPaths({ items: [asJson({ channel: "email", field: "subject" })] })).toEqual([
      "items.0.text",
    ]);
  });

  it("accepts_a_raw_string_at_the_length_cap", () => {
    expect(fitPaths({ items: [padded(25024)] })).toEqual([]);
  });

  it("rejects_a_raw_string_one_past_the_length_cap", () => {
    expect(fitPaths({ items: [padded(25025)] })).toEqual(["items.0"]);
  });
});
