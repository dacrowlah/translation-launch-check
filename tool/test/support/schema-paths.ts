import type { z } from "zod";
import { copyFitSchema } from "../../src/presentation/schemas.js";
import { testRules } from "./rules.js";

/** The issue paths of a failed zod parse, dotted: `items.0.text`. */
export const issuePaths = (error: z.ZodError): string[] =>
  error.issues.map((i) => i.path.join("."));

/** The dotted issue paths of a parse result; none for a success. */
export const pathsOf = (result: z.ZodSafeParseResult<unknown>): string[] =>
  result.success ? [] : issuePaths(result.error);

/** `copyFitSchema` under the test rules' limits, applied to `input`. */
export const parseCopyFit = (input: unknown) => copyFitSchema(testRules().limits).safeParse(input);

/** The dotted issue paths `copyFitSchema` reports for `input`. */
export const fitPaths = (input: unknown): string[] => pathsOf(parseCopyFit(input));
