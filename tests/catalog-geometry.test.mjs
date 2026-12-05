import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveClickerGeometry, resolvePuzzleCasings } from "../lib/fidget/catalog-geometry.mjs";
import { options } from "./fixtures/catalog-api.mjs";

test("Clicker defaults apply only until geometry has been chosen", () => {
  const diameter = options.clickerRules.hangTabDiameterMm;
  assert.deepEqual(resolveClickerGeometry({ shape: null, hole: null }, "border", diameter.default), { shape: "border", hole: 5 });
  assert.deepEqual(resolveClickerGeometry({ shape: null, hole: 4 }, "border", diameter.default), { shape: "border", hole: 4 });
  assert.deepEqual(resolveClickerGeometry({ shape: "heart", hole: 3 }, "border", diameter.default), { shape: "heart", hole: 3 });
});

test("Puzzle keeps each saved casing and defaults only unset positions", () => {
  assert.deepEqual(resolvePuzzleCasings(["bubbly", "smooth", "bubbly"], "smooth"),
    ["bubbly", "smooth", "bubbly", "smooth", "smooth", "smooth", "smooth", "smooth"]);
  assert.deepEqual(resolvePuzzleCasings([undefined, "smooth"], "bubbly"),
    ["bubbly", "smooth", "bubbly", "bubbly", "bubbly", "bubbly", "bubbly", "bubbly"]);
});
