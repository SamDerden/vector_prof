import assert from "node:assert/strict";
import test from "node:test";

import { programWebsite } from "../lib/opportunity-catalog.ts";

test("verified program link takes precedence over the organizer's site", () => {
  assert.equal(programWebsite({ website: "https://example.org/program", organization: { website: "https://example.org/" } }), "https://example.org/program");
});

test("incomplete program URL does not hide a valid organizer link", () => {
  assert.equal(programWebsite({ website: "уточняется", organization: { website: "example.org/admissions" } }), "https://example.org/admissions");
});

test("no link is fabricated if neither address is usable", () => {
  assert.equal(programWebsite({ website: "уточняется", organization: { website: "не указано" } }), undefined);
});
