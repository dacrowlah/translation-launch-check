import { describe, expect, it } from "vitest";
import { fitPaths, parseCopyFit as parse } from "../support/schema-paths.js";

const ITEM = { channel: "email", field: "subject", text: "Hallo", master: "Hello" };
const asJson = (value: unknown) => JSON.stringify(value);
const escapedUnits = (value: string) =>
  value
    .split("")
    .map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`)
    .join("");
const maximalEscapedItem = () => {
  const [short, long] = ["\u{1f600}".repeat(40), "\u{1f600}".repeat(1000)].map(escapedUnits);
  return `{"channel":"${short}","field":"${short}","text":"${long}","master":"${long}"}`;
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

  it.each([
    "channel: email | field: subject | text: Hallo",
    "{not json",
    "",
    "[1]",
    "7",
    "null",
    asJson(asJson(ITEM)),
    "\uFEFF" + asJson(ITEM),
    asJson([ITEM]),
  ])("rejects_the_string_%j", (raw) => {
    expect(fitPaths({ items: [raw] })).toEqual(["items.0"]);
  });

  it("rejects_a_json_string_with_a_number_field_at_that_field", () => {
    const raw = '{"channel":1,"field":"subject","text":"Hallo","master":"Hello"}';
    expect([fitPaths({ items: [raw] }), fitPaths({ items: [{ ...ITEM, channel: 1 }] })]).toEqual([
      ["items.0.channel"],
      ["items.0.channel"],
    ]);
  });

  it("rejects_a_json_string_with_a_null_master_at_that_field", () => {
    const raw = '{"channel":"email","field":"subject","text":"Hallo","master":null}';
    expect([fitPaths({ items: [raw] }), fitPaths({ items: [{ ...ITEM, master: null }] })]).toEqual([
      ["items.0.master"],
      ["items.0.master"],
    ]);
  });

  it("strips_a___proto___key_and_unknown_keys_from_the_parsed_object", () => {
    const raw =
      '{"__proto__":{"polluted":true},"extra":1,"channel":"email","field":"subject","text":"Hallo"}';
    const parsed = parse({ items: [raw] });
    const item = parsed.success ? parsed.data.items[0] : undefined;
    expect([item, Object.getPrototypeOf(item) === Object.prototype]).toEqual([
      { channel: "email", field: "subject", text: "Hallo" },
      true,
    ]);
  });

  it("accepts_a_maximal_item_with_every_code_point_escaped", () => {
    const raw = maximalEscapedItem();
    expect([raw.length, fitPaths({ items: [raw] })]).toEqual([25007, []]);
  });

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
