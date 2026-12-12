import assert from "node:assert/strict";
import test from "node:test";
import { primaryActivityWebsite } from "../lib/primary-activity-access.ts";

test("junior activities keep working organizer links and omit an unavailable source", () => {
  assert.equal(primaryActivityWebsite("https://konkurs-chip.ru/"), "https://konkurs-chip.ru/");
  assert.equal(primaryActivityWebsite("https://schoolkaleidoscope.com/course/zamechatelnye-zhivotnye/"), "https://schoolkaleidoscope.com/course/zamechatelnye-zhivotnye/");
  assert.equal(primaryActivityWebsite("https://irs.academy/kurs_po_detskomu_bloggingu/?from=catalog"), undefined);
  assert.equal(primaryActivityWebsite("https://name:password@konkurs-chip.ru/"), undefined);
  assert.equal(primaryActivityWebsite(null), undefined);
});
