import test from "node:test";
import assert from "node:assert/strict";
import { createScopeLoader, versionedModuleUrl } from "../src/app/studio/runtime/index.js";

const scope = (id) => ({ id, areaId: `${id}Area`, selector: `#${id}`, label: id, template: `<div id="${id}"></div>` });

test("versionedModuleUrl добавляет ревизию", () => {
  assert.equal(versionedModuleUrl("/a.js", 5), "/a.js?scope-revision=5");
  assert.equal(versionedModuleUrl("/a.js?x=1", 5), "/a.js?x=1&scope-revision=5");
  assert.equal(versionedModuleUrl("/a.js"), "/a.js");
});

test("загрузчик регистрирует области в порядке приложения и не кеширует ошибку", async () => {
  let fail = true;
  const fetch = async () => (fail
    ? { ok: false, status: 503 }
    : { ok: true, json: async () => ({ scopes: [{ definition: scope("b") }, { definition: scope("a") }] }) });
  const loader = createScopeLoader({ fetch, preferred: ["b", "a"] });
  await assert.rejects(loader.loadScopes(), /503/);
  fail = false;
  const scopes = await loader.loadScopes();
  assert.deepEqual(scopes.map((item) => item.id), ["b", "a"]);
  assert.equal(loader.getScope("a").label, "a");
  assert.deepEqual(loader.listTools().tools, []);
});
