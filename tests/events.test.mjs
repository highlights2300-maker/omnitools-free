import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildEvent, EVENTS } from "../app/lib/privacy-events.mjs";
import { TOOL_SLUGS } from "../app/lib/tool-slugs.mjs";

test("tool slug list equals the folders in app/tools", () => {
  const dirs = fs.readdirSync("app/tools", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  assert.deepEqual([...TOOL_SLUGS].sort(), dirs);
  assert.equal(dirs.length, 45);
});
test("valid event passes with only tool", () => {
  assert.deepEqual(buildEvent("tool_opened", { tool: "pdf-merger" }, TOOL_SLUGS), { name: "tool_opened", props: { tool: "pdf-merger" } });
});
test("extra properties (file names, text, e-mail, numbers) are dropped, never forwarded", () => {
  const e = buildEvent("output_downloaded", { tool: "pdf-merger", filename: "secret-contract.pdf", text: "hello", email: "a@b.co", size: 123, password: "x" }, TOOL_SLUGS);
  assert.deepEqual(e.props, { tool: "pdf-merger" });
  assert.equal(JSON.stringify(e).includes("secret"), false);
});
test("unknown events and tools are rejected", () => {
  assert.equal(buildEvent("page_text_typed", { tool: "pdf-merger" }, TOOL_SLUGS), null);
  assert.equal(buildEvent("tool_opened", { tool: "../../etc/passwd" }, TOOL_SLUGS), null);
  assert.equal(buildEvent("tool_opened", { tool: "my-secret-file-name" }, TOOL_SLUGS), null);
  assert.equal(buildEvent("tool_opened", {}, TOOL_SLUGS), null);
  assert.equal(buildEvent("tool_opened", null, TOOL_SLUGS), null);
});
test("related click needs a valid destination tool", () => {
  assert.deepEqual(buildEvent("related_tool_clicked", { tool: "pdf-merger", to: "pdf-splitter" }, TOOL_SLUGS).props, { tool: "pdf-merger", to: "pdf-splitter" });
  assert.equal(buildEvent("related_tool_clicked", { tool: "pdf-merger", to: "evil" }, TOOL_SLUGS), null);
  assert.equal(buildEvent("related_tool_clicked", { tool: "pdf-merger" }, TOOL_SLUGS), null);
});
test("exactly the documented eight events exist", () => assert.equal(EVENTS.length, 8));
