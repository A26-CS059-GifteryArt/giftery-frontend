import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { ApiError, createApiClient, designPreviewUrl } from "../lib/api/client.mjs";
import { clickerApprovalSpec, uvApprovalSpec } from "../lib/fidget/approval-spec.mjs";
import { uvRegistration } from "../lib/fidget/uv-registration.mjs";
import { admin, artwork, catalogServer, draft, draftResult, mappings, options, unauthorized } from "./fixtures/catalog-api.mjs";

test("saved preview paths resolve against the backend origin, not the frontend or /api/v1 twice", () => {
  const base = "http://localhost:5000/api/v1/";
  for (const code of ["GFT-AAAAA2", "GFT-AAAAA3"]) {
    for (const asset of ["preview", "preview-model"]) {
      const path = `/api/v1/designs/${code}/${asset}`;
      assert.equal(designPreviewUrl(path, base), `http://localhost:5000${path}`);
    }
  }
  for (const path of [null, undefined, "", " ", "https://elsewhere.test/model", "//elsewhere.test/model", "javascript:alert(1)"]) {
    assert.equal(designPreviewUrl(path, base), null);
  }
  assert.equal(designPreviewUrl("/api/v1/designs/GFT-AAAAA2/preview", "not a URL"), null);
});

test("catalog requests use the /api/v1 base and return category-filtered mappings", async t => {
  const api = await fixtureClient(t);
  assert.deepEqual(await api.catalogOptions(), options);
  assert.deepEqual(await api.shopeeMappings("PUZZLE_KEYCAP"), [mappings[0]]);
  assert.deepEqual(await api.shopeeMappings("CLICKER_3D"), [mappings[1]]);
  assert.deepEqual(await api.shopeeMappings("KEYCHAIN_UV"), []);
});

test("admin login sends JSON and the admin profile uses a caller-supplied bearer token", async t => {
  const api = await fixtureClient(t);
  const session = await api.adminLogin({ email: admin.email, password: "fixture-password" });
  assert.deepEqual(session, { token: "fixture-token", user: admin });
  assert.deepEqual(await api.adminMe(session.token), admin);
  assert.deepEqual(await api.catalogOptions(), options);
});

test("contract errors keep the backend code, status, message and details", async t => {
  const api = await fixtureClient(t);
  await assert.rejects(api.adminMe("invalid-token"), error => {
    assert(error instanceof ApiError);
    assert.equal(error.status, 401);
    assert.equal(error.code, unauthorized.code);
    assert.equal(error.message, unauthorized.message);
    assert.deepEqual(error.details, unauthorized.details);
    return true;
  });
});

test("unconfigured and invalid base URLs are reported without making requests", async () => {
  const unset = createApiClient("");
  assert.equal(unset.configured, false);
  await assert.rejects(unset.catalogOptions(), { code: "API_UNCONFIGURED" });
  await assert.rejects(createApiClient("invalid").catalogOptions(), { code: "API_INVALID_URL" });
});

test("transport failures use ApiError when no response is available", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  const api = createApiClient("http://127.0.0.1:4000/api/v1");
  await assert.rejects(api.catalogOptions(), error => {
    assert(error instanceof ApiError);
    assert.equal(error.code, "API_UNREACHABLE");
    assert.equal(error.status, undefined);
    return true;
  });
});

test("request cancellation still propagates the caller's abort reason", async t => {
  const api = await fixtureClient(t);
  const reason = new DOMException("Stopped by caller", "AbortError");
  await assert.rejects(api.catalogOptions(AbortSignal.abort(reason)), error => error === reason);
});

test("artwork upload sends the multipart file and background selection and reads the UV recommendation", async t => {
  const api = await fixtureClient(t);
  const motif = new File(["png"], "motif.png", { type: "image/png" });
  assert.deepEqual(await api.uploadArtwork(motif, false), artwork);
  await assert.rejects(api.uploadArtwork(motif, true), { code: "INVALID_FILE", status: 400 });
});

test("AI returns a draft with clarifications or lets the studio fall back to manual editing", async t => {
  const api = await fixtureClient(t);
  assert.deepEqual(await api.keycapDraft("Buatkan ADAM", null), draftResult);
  const fallback = await api.keycapDraft("fallback", draft);
  assert.equal(fallback.fallbackManual, true);
  assert.equal(fallback.draft, null);
  await assert.rejects(api.keycapDraft("503", draft), {code: "AI_SERVICE_UNAVAILABLE", status: 503});
});

test("AI preserves intent, summary, and clarifications when draft is null without fallback", async t => {
  const responses = {
    oos: {
      aiDraftLogId: "log_oos",
      fallbackManual: false,
      intent: "OUT_OF_SCOPE",
      draft: null,
      clarifications: [],
      summary: "Silakan hubungi admin Shopee/Tokopedia untuk pertanyaan harga.",
    },
    rec: {
      aiDraftLogId: "log_rec",
      fallbackManual: false,
      intent: "ASK_RECOMMENDATION",
      draft: null,
      clarifications: [{ field: "text", question: "Nama atau teks apa yang diinginkan?" }],
      summary: "Inspirasi template yang bisa dipilih: \"YOU pastel\".",
    },
  };
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { prompt } = JSON.parse(body);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: true, data: prompt === "harga?" ? responses.oos : responses.rec }));
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));

  const api = createApiClient(`http://127.0.0.1:${server.address().port}/api/v1/`);
  assert.deepEqual(await api.keycapDraft("harga?", draft), responses.oos);
  assert.deepEqual(await api.keycapDraft("rekomendasi desain", draft), responses.rec);
});

test("validation preserves individual errors and the UV recommendation", async t => {
  const api = await fixtureClient(t);
  await assert.rejects(api.validateDesign({...draft, category: "PUZZLE_KEYCAP", text: "TOLAK"}), {
    code: "VALIDATION_ERROR",
    details: [
      {field: "text", message: "Nama ini tidak dapat disetujui oleh layanan uji."},
      {field: "letters.0.bodyColorHex", message: "Periksa warna latar tombol pertama."},
    ],
  });
  await assert.rejects(api.validateDesign({
    category: "CLICKER_3D", baseShape: "Disk", baseColorHex: "#000000", text: "TEST",
    artworkColors: ["#112233", "#223344", "#334455", "#445566"],
  }), {
    code: "COLOR_LIMIT_EXCEEDED_USE_2D",
    details: [{field: "category", recommendedCategory: "CLICKER_2D_UV", detectedColorCount: 5}],
  });
});

test("clicker approval submits production colors, physical options and an artwork source", async t => {
  const api = await fixtureClient(t);
  const settings = { source: "text", text: " GIFT ", font: "Giftery Sans", split: true, size: 64, hang: true, hole: 5, hangAngle: 90, strip: false };
  const model = { parts: [
    { id: "housing", color: "#263147" },
    { id: "cap", color: "#ffffff" },
    { id: "art-0", color: "#FFFFFF" },
    { id: "art-1", color: "#ff0000" },
  ] };
  const spec = clickerApprovalSpec(settings, "Disk", model, { housing: "#abcdef" });
  assert.deepEqual(spec, {
    category: "CLICKER_3D", baseShape: "Disk", baseColorHex: "#ABCDEF", hangTab: true, holeDiameterMm: 5,
    switchCount: 1, artworkColors: ["#FFFFFF", "#FF0000"], removeWhiteBg: false, text: "GIFT",
    configuration: { source: "text", sizeMm: 64, hangAngleDeg: 90, fontName: "Giftery Sans", split: true,
      partColors: { housing: "#ABCDEF", cap: "#FFFFFF", "art-0": "#FFFFFF", "art-1": "#FF0000" } },
  });
  assert.equal((await api.validateDesign(spec)).valid, true);
  const image = clickerApprovalSpec({ ...settings, source: "image", hang: false, strip: true }, "Outline", model, {}, "tmp_art_" + "a".repeat(32));
  assert.equal(image.uploadToken, "tmp_art_" + "a".repeat(32));
  assert.equal(image.hangTab, false);
  assert.equal(image.removeWhiteBg, false);
  assert.equal(Object.hasOwn(image, "text"), false);
  assert.equal(Object.hasOwn(image, "holeDiameterMm"), false);
  assert.equal((await api.validateDesign(image)).valid, true);
});

test("both UV studios submit the base shape, registration, and selected background handling", async t => {
  const api = await fixtureClient(t);
  const registration = uvRegistration(45, 50, 7);
  const token = "tmp_art_" + "a".repeat(32);
  for (const category of ["CLICKER_2D_UV", "KEYCHAIN_UV"]) {
    const spec = uvApprovalSpec(category, "#F4E7CE", registration, token, category === "KEYCHAIN_UV");
    assert.deepEqual(spec, { category, baseShape: "Round sq.", baseColorHex: "#F4E7CE", uvRegistration: registration,
      uploadToken: token, removeWhiteBg: category === "KEYCHAIN_UV" });
    assert.equal((await api.validateDesign(spec)).resolvedCategory, category);
  }
});

test("validation precedes multipart approval and the saved design is returned by code", async t => {
  const api = await fixtureClient(t);
  const spec = {...draft, category: "PUZZLE_KEYCAP", aiDraftLogId: draftResult.aiDraftLogId};
  const assets = {
    model3mf: new Blob([Buffer.from("504b0304", "hex")], {type:"model/3mf"}),
    previewPng: new Blob([Buffer.from("89504e470d0a1a0a", "hex")], {type:"image/png"}),
  };
  await assert.rejects(api.approveDesign(spec, assets), {code: "VALIDATION_ERROR", status: 422});
  const validated = await api.validateDesign(spec);
  assert.equal(validated.valid, true);
  assert.equal(validated.matchedVariant.variantKey, "KEYCAP_4");
  const approved = await api.approveDesign(spec, assets);
  assert.equal(approved.status, "APPROVED_FINAL");
  assert.equal(approved.summary.title, "ADAM");
  assert.deepEqual(await api.getDesign(approved.designCode), approved);
  await assert.rejects(api.getDesign("GFT-ZZZZZZ"), {code: "DESIGN_NOT_FOUND", status: 404});
});

async function fixtureClient(t) {
  const server = catalogServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  return createApiClient(`http://127.0.0.1:${server.address().port}/api/v1/`);
}
