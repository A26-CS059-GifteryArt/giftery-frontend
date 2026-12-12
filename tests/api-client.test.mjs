import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { ApiError, createApiClient } from "../lib/api/client.mjs";
import { admin, artwork, catalogServer, draft, draftResult, mappings, options, unauthorized } from "./fixtures/catalog-api.mjs";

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

test("validation preserves individual errors and the UV recommendation", async t => {
  const api = await fixtureClient(t);
  await assert.rejects(api.validateDesign({...draft, category: "PUZZLE_KEYCAP", text: "TOLAK"}), {
    code: "VALIDATION_ERROR",
    details: [
      {field: "text", message: "Nama ini tidak dapat disetujui oleh layanan uji."},
      {field: "letters.0.bodyColorHex", message: "Periksa warna latar tombol pertama."},
    ],
  });
  await assert.rejects(api.validateDesign({category: "CLICKER_3D", detectedColorCount: 5}), {
    code: "COLOR_LIMIT_EXCEEDED_USE_2D",
    details: [{field: "category", recommendedCategory: "CLICKER_2D_UV", detectedColorCount: 5}],
  });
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
