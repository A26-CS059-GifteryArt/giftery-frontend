import assert from "node:assert/strict";
import { test } from "node:test";
import { aiKeycapTemplates, designTemplates, designTemplateHref, designTemplatePalette, getDesignTemplate } from "../lib/design-templates.mjs";
import { isPuzzleText } from "../lib/fidget/puzzle-spec.mjs";

test("gallery links resolve to the template in its matching studio", () => {
  assert.equal(new Set(designTemplates.map(template => template.id)).size, designTemplates.length);
  for (const template of designTemplates) {
    const url = new URL(designTemplateHref(template), "https://gifteryart.test");
    assert.equal(url.pathname, template.studio === "puzzle" ? "/generator/puzzle-keycap" : "/generator/fidget-clicker");
    assert.equal(getDesignTemplate(url.searchParams.get("template"), template.studio), template);
    assert.equal(getDesignTemplate(template.id, template.studio === "puzzle" ? "clicker" : "puzzle"), undefined);
  }
});

test("unknown, missing, and non-template studio parameters leave normal editor defaults alone", () => {
  for (const id of [null, "", "missing", "__proto__", "constructor", '{"text":"injected"}']) {
    assert.equal(getDesignTemplate(id, "clicker"), undefined);
    assert.equal(getDesignTemplate(id, "puzzle"), undefined);
  }
  for (const studio of ["keychain", "clicker-uv"]) {
    for (const template of designTemplates) assert.equal(getDesignTemplate(template.id, studio), undefined);
  }
});

test("example designs provide printable text settings and a complete palette shared by preview and editor", () => {
  for (const template of designTemplates) {
    const { settings, colors } = template;
    assert.match(settings.text, /^[A-Z0-9]{1,8}$/);
    assert.equal(settings.font, "Giftery Sans");
    assert.equal(settings.shape, "square");
    assert.equal(settings.hang, false);
    assert.ok(Object.values(colors).every(color => /^#[a-f0-9]{6}$/i.test(color)));
    assert.ok(new Set(Object.values(colors)).size <= 4);
    const palette = designTemplatePalette(template);
    assert.equal(palette.base, colors.housing);
    assert.equal(palette.caps.length, settings.text.length);
    assert.equal(palette.letters.length, settings.text.length);
    if (template.studio === "puzzle") {
      assert.ok(isPuzzleText(settings.text, 8));
      assert.ok([30, 35, 40].includes(settings.size));
      assert.equal(template.bodyStyles.length, settings.text.length);
      for (let i = 0; i < settings.text.length; i++) {
        assert.equal(palette.caps[i], colors[`key-${i}-cap`]);
        assert.equal(palette.letters[i], colors[`key-${i}-art-0`]);
        assert.ok(["smooth", "bubbly"].includes(template.bodyStyles[i]));
      }
    } else {
      assert.ok(settings.size >= 32 && settings.size <= 120);
      assert.equal(palette.caps[0], colors.cap);
      assert.equal(palette.letters[0], colors["art-0"]);
      assert.ok(settings.hole >= 3 && settings.hole <= 8);
    }
  }
});

test("template colors match the active catalog palette and export valid AI context templates", () => {
  const catalogHexes = new Set([
    "#FFFFFF", "#000000", "#FCC7D5", "#F5547C", "#2458E9",
    "#C52C18", "#F6DA5A", "#34A853", "#8B5CF6", "#A6A9AA",
  ]);
  for (const template of designTemplates) {
    for (const hex of Object.values(template.colors)) {
      assert.ok(catalogHexes.has(hex.toUpperCase()), `${template.id} uses non-catalog color ${hex}`);
    }
  }
  const aiTemplates = aiKeycapTemplates();
  assert.equal(aiTemplates.length, designTemplates.filter(t => t.studio === "puzzle").length);
  for (const item of aiTemplates) {
    assert.ok(item.id && item.title);
    assert.ok(Array.isArray(item.tags) && item.tags.length > 0);
    assert.ok(item.baseColorHex && catalogHexes.has(item.baseColorHex));
    assert.ok(Array.isArray(item.capColors) && item.capColors.every(hex => catalogHexes.has(hex)));
    assert.ok(["Smooth", "Bubbly"].includes(item.casingStyle ?? ""));
    assert.ok(["Kecil", "Sedang", "Besar"].includes(item.size ?? ""));
  }
});
