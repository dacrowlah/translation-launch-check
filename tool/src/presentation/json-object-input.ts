import { z } from "zod";

const parsedOrRaw = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

const readable = (value: unknown, maxChars: number): unknown =>
  typeof value === "string" && value.length <= maxChars ? parsedOrRaw(value) : value;

/**
 * `schema`, or a string of at most `maxChars` UTF-16 code units (string length) that holds a
 * JSON object for it. A calling model sometimes sends each array element JSON-encoded. Any
 * other string reaches `schema` unchanged (too long, not JSON) or parsed (JSON that is not an
 * object), and `schema` rejects it.
 */
export const objectOrJsonString = <T extends z.ZodObject>(schema: T, maxChars: number) =>
  z.preprocess((value) => readable(value, maxChars), schema);
