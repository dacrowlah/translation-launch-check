import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp, TOKEN } from "../support/app.js";
import { discoveryOf, outcome, postTo } from "../support/http.js";

let server: Server;
let base = "";
beforeAll(async () => ({ server, base } = await startApp()));
afterAll(() => server.close());

const ITEM = { channel: "google_ads", field: "headline", text: "x".repeat(31) };
const EXPECTED = {
  status: "ok",
  items: [
    {
      channel: "google_ads",
      field: "headline",
      unit: "ads_chars",
      encoding: null,
      length: 31,
      limit: 30,
      fits: false,
      over_by: 1,
      severity: "blocker",
      template_artifacts: [],
    },
  ],
};
const fit = (items: unknown[]) =>
  postTo(base, "/tools/copy-fit-check", { parameters: { items } }, TOKEN);

describe("copy_fit_check over HTTP", () => {
  it("answers_a_json_string_item_with_the_literal_result", async () => {
    expect(await outcome(await fit([JSON.stringify(ITEM)]))).toEqual([200, EXPECTED]);
  });

  it("answers_an_object_item_with_the_same_result", async () => {
    expect(await outcome(await fit([ITEM]))).toEqual([200, EXPECTED]);
  });

  it("answers_invalid_input_for_an_empty_items_array", async () => {
    expect(await outcome(await fit([]))).toEqual([200, { status: "invalid_input" }]);
  });

  it("answers_invalid_input_for_a_pipe_format_string", async () => {
    const res = await fit(["channel: email | field: subject | text: Hallo"]);
    expect(await outcome(res)).toEqual([200, { status: "invalid_input" }]);
  });

  it("tells_the_caller_the_element_shape_in_discovery", async () => {
    const functions = await discoveryOf(base);
    const items = functions.find((f) => f.name === "copy_fit_check")?.parameters[0];
    expect(items?.description).toContain("{channel, field, text, master?}");
  });
});
