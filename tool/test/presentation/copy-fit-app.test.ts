import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp, TOKEN } from "../support/app.js";
import { outcome, postTo } from "../support/http.js";

let server: Server;
let base = "";
beforeAll(async () => ({ server, base } = await startApp()));
afterAll(() => server.close());

const ITEM = { channel: "google_ads", field: "headline", text: "x".repeat(31) };
const fit = (items: unknown[]) =>
  postTo(base, "/tools/copy-fit-check", { parameters: { items } }, TOKEN);

describe("copy_fit_check over HTTP", () => {
  it("answers_a_json_string_item_exactly_as_the_object_item", async () => {
    const [asObject, asString] = [await fit([ITEM]), await fit([JSON.stringify(ITEM)])];
    expect(await outcome(asString)).toEqual(await outcome(asObject));
  });

  it("answers_invalid_input_for_a_pipe_format_string", async () => {
    const res = await fit(["channel: email | field: subject | text: Hallo"]);
    expect(await outcome(res)).toEqual([200, { status: "invalid_input" }]);
  });

  it("tells_the_caller_the_element_shape_in_discovery", async () => {
    const body = (await (await fetch(`${base}/discovery`)).json()) as {
      functions: { name: string; parameters: { description: string }[] }[];
    };
    const items = body.functions.find((f) => f.name === "copy_fit_check")?.parameters[0];
    expect(items?.description).toContain("{channel, field, text, master?}");
  });
});
