/**
 * Загрузка каталога областей у хоста приложения.
 *
 * Каркас не обходит файловую систему: хост отдаёт состав областей одним JSON
 * `{ scopes: [{ folder, registry, entry, hasEntry, revision, definition? }] }`.
 * Загрузчик приводит области к порядку приложения, регистрирует паспорта,
 * монтирует разметку, активирует реализации и собирает производные каталоги.
 */
import { createScopeRegistry, mountScopeNodes } from "../scopes/registry.js";
import { createScopeOrder } from "../composition/order.js";
import { createToolCatalogue } from "../shell/tool-catalogue.js";
import { collectTopbarMenus, toMenuSpec } from "../topbar/index.js";
import { collectHelpTopics } from "../help/index.js";
import { listViewportContributions } from "../contributions/view-contributions.js";

/** URL модуля с меткой ревизии: после перезапуска хоста браузер берёт свежий файл. */
export function versionedModuleUrl(url, revision) {
  if (revision == null || revision === "") return url;
  return `${url}${String(url).includes("?") ? "&" : "?"}scope-revision=${encodeURIComponent(revision)}`;
}

/** Импорт по URL; при ошибке один повтор по адресу с меткой `scope-retry`. */
export async function importScopeUrl(url) {
  try {
    return await import(/* @vite-ignore */ url);
  } catch (first) {
    const retry = `${url}${String(url).includes("?") ? "&" : "?"}scope-retry=${Date.now()}`;
    try {
      return await import(/* @vite-ignore */ retry);
    } catch (second) {
      second.cause ??= first;
      throw second;
    }
  }
}

/**
 * @param {{endpoint?: string, preferred?: string[], host?: string, rootHost?: string, fetch?: typeof fetch}} [options]
 */
export function createScopeLoader({
  endpoint = "/api/scopes",
  preferred = [],
  host = "#studioContent, main.b-main",
  rootHost = "#appRoot, body",
  fetch: fetchImpl = globalThis.fetch,
} = {}) {
  const registry = createScopeRegistry();
  const order = createScopeOrder(preferred);
  const implementations = new Map();
  let loading = null;
  let entries = [];

  const moduleUrl = (path, entry) => versionedModuleUrl(path, entry.revision);

  /** Каталог → реестр. Успех кешируется, ошибка — нет. */
  function loadScopes() {
    loading ??= (async () => {
      const response = await fetchImpl(endpoint);
      if (!response.ok) throw new Error(`Каталог областей: ${response.status}`);
      const catalog = await response.json();
      entries = Array.isArray(catalog?.scopes) ? catalog.scopes : [];
      const definitions = [];
      for (const entry of entries) {
        const definition = entry.definition ?? (await importScopeModule(entry, "registry"));
        if (definition?.id) definitions.push({ entry, definition });
      }
      definitions.sort((a, b) => order.compare(a.definition, b.definition));
      for (const { entry, definition } of definitions) {
        registry.register(definition);
        if (entry.hasEntry) implementations.set(definition.id, entry);
      }
      return registry.list();
    })().catch((error) => {
      loading = null;
      throw error;
    });
    return loading;
  }

  async function importScopeModule(entry, kind = "entry") {
    const path = kind === "registry" ? entry.registry : entry.entry;
    const module = await importScopeUrl(moduleUrl(path, entry));
    return module?.default ?? module;
  }

  async function mountScopes() {
    await loadScopes();
    mountScopeNodes(registry, document, { host, rootHost });
    return registry.list();
  }

  /** Привязывает реализации и вызывает `activate`; возвращает функцию очистки. */
  async function activateScopes(context = {}) {
    await loadScopes();
    const cleanups = [];
    for (const [id, entry] of implementations) {
      try {
        const implementation = await importScopeModule(entry);
        const scope = registry.bind({ ...registry.get(id), ...implementation, id });
        const node = document.querySelector(scope.selector);
        const cleanup = await scope.activate?.({ ...context, node, scope });
        if (typeof cleanup === "function") cleanups.push(cleanup);
      } catch (error) {
        console.error(`Область ${id}: не удалось активировать`, error);
      }
    }
    return () => {
      for (const cleanup of cleanups.splice(0).reverse()) cleanup();
    };
  }

  return Object.freeze({
    registry: () => registry,
    loadScopes,
    importScopeModule,
    listScopes: () => registry.list(),
    getScope: (id) => registry.get(id) ?? null,
    listTools: () => createToolCatalogue(registry),
    listViewportContributions,
    mountScopes,
    activateScopes,
    listTopbarMenus: () => collectTopbarMenus(registry.list()),
    listHelpTopics: () => collectHelpTopics(registry.list()),
    listTopbarSpec: () => toMenuSpec(collectTopbarMenus(registry.list())),
  });
}
