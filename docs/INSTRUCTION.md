# Инструкция

Как подключить и использовать `framework-preparatorio`. Структура каталогов описана в [ARC-INSTRUCTION.md](ARC-INSTRUCTION.md).

## Содержание

1. [Установка и проверка](#установка-и-проверка)
2. [Структура и точки входа](#структура-и-точки-входа)
3. [Область (scope)](#область-scope)
4. [Сборка приложения из паспортов](#сборка-приложения-из-паспортов)
5. [Доступность элементов управления](#доступность-элементов-управления)
6. [Вклады в меню](#вклады-в-меню)
7. [Тулбар и справка](#тулбар-и-справка)
8. [Загрузка каталога областей](#загрузка-каталога-областей)
9. [Оболочка и док](#оболочка-и-док)
10. [Ядро приложения](#ядро-приложения)
11. [Область viewport3d](#область-viewport3d)
12. [Справочник API](#справочник-api)
13. [Тесты](#тесты)

## Установка и проверка

```bash
npm install git+https://github.com/Kilyakus/framework-preparatorio.git
```

Требуется Node.js >= 20. Зависимостей времени выполнения нет. Peer-зависимость `uix-preparatorio` (>= 2.0.3, необязательная) нужна для `/shell`, `/browser` и интерфейса `viewport3d`; `three` для `viewport3d` приложение передаёт само. Dev-зависимости: `three`, `jsdom`.

Единственный скрипт:

| Команда | Действие |
| --- | --- |
| `npm test` | `node --test tests/*.test.js` |

Стили `uix-preparatorio` подключаются приложением: `import "uix-preparatorio/styles.css"`.

## Структура и точки входа

| Путь | Назначение |
| --- | --- |
| `src/app/main.js` | корневой вход пакета |
| `src/app/engine/core/` | ядро: приложение, модули, контейнер, события, конфигурация |
| `src/app/engine/viewport3d/runtime.js` | runtime 3D-просмотра без DOM |
| `src/app/studio/scopes/` | реестр областей, связывание, доступность элементов |
| `src/app/studio/contributions/` | реестры вкладов в меню |
| `src/app/studio/composition/` | порядок и регистрация паспортов |
| `src/app/studio/{topbar,help,menu,shell,runtime}/` | тулбар, справка, перенос узлов в меню, оболочка, загрузчик каталога |
| `src/app/studio/scopes/viewport3d/` | область 3D-просмотра |
| `src/plugins/worlds/studio.js` | встроенная карта `studio` |
| `src/config/app.js` | константы `PANEL_HOSTS`, `ROOT_HOSTS` |
| `src/web/assets/css/viewport3d.css` | стили `viewport3d` |

Экспорты из `package.json`:

| Импорт | Файл |
| --- | --- |
| `framework-preparatorio` | `src/app/main.js` |
| `/browser` | `src/app/studio/browser.js` |
| `/scopes` | `src/app/studio/scopes/index.js` |
| `/scopes/viewport3d` | `src/app/studio/scopes/viewport3d/index.js` |
| `/scopes/viewport3d/styles.css` | `src/web/assets/css/viewport3d.css` |
| `/contributions` | `src/app/studio/contributions/view-contributions.js` |
| `/menu` | `src/app/studio/menu/index.js` |
| `/topbar` | `src/app/studio/topbar/index.js` |
| `/help` | `src/app/studio/help/index.js` |
| `/runtime` | `src/app/studio/runtime/index.js` |
| `/shell` | `src/app/studio/shell/index.js` |
| `/composition` | `src/app/studio/composition/index.js` |
| `/core` | `src/app/engine/core/index.js` |
| `/package.json` | `package.json` |

Корневой вход реэкспортирует `/scopes`, `/contributions`, `/composition`, `/core` и часть `/scopes/viewport3d`. `/browser` добавляет к корневому `/menu`, `/shell`, `/topbar`, `/help` и `/runtime`. Без `uix-preparatorio` работают корень, `/core`, `/scopes`, `/contributions`, `/composition`, `/topbar`, `/help`, `/runtime` и `/menu`; `/shell` и `/browser` импортируют библиотеку.

## Область (scope)

Область — панель дока. Паспорт — замороженный объект:

| Поле | Тип | Обязательно | Назначение |
| --- | --- | --- | --- |
| `id` | `string` | да | `/^[a-z][a-z0-9-]*$/`, уникален; совпадает с `data-scope-slot` |
| `areaId` | `string` | да | id зоны дока и сохранённой раскладки, уникален |
| `selector` | `string` | да | CSS-селектор корня шаблона, уникален |
| `label` | `string` | да | подпись вкладки |
| `template` | `string` | да | HTML с одним корневым элементом, подходящим под `selector` |
| `kind` | `"scope"` | нет | у движка: движок приносит область |
| `hideable` | `boolean` | нет | пользователь может скрыть область |
| `placement` | `"root"` | нет | без слота узел идёт в `ROOT_HOSTS`, а не в `PANEL_HOSTS` |
| `order` | `number` | нет | приоритет над списком `preferred` |
| `dependencies` | `{selector, requires: string[]}[]` | нет | элементы, доступные только при наличии областей |
| `tools` | `{id, nodeId, label, order?}[]` | нет | инструменты; `id` и `nodeId` уникальны по всему реестру |
| `requiresEngines` | `string[]` | нет | у области плагина: без этих движков не регистрируется |
| `viewContributions` | `Contribution[]` | нет | вклады в меню «Вид» |
| `viewportContributions` | `Contribution[]` | нет | вклады в меню области просмотра |
| `topbarMenus`, `topbarSections` | массивы | нет | меню тулбара |
| `help` | `{label?, order?, template}` | нет | тема справки |

`register` бросает `Error`, если нарушены правила выше. `bind(implementation)` заменяет паспорт реализацией (паспорт плюс методы) и требует совпадения `id`, `areaId`, `selector`, `template`.

Реализация — тот же объект с методами, например `activate`. Состав методов определяет приложение; каркас сам вызывает только `activate` (из `createScopeLoader().activateScopes` и встроенной `viewport3d`).

```js
const passport = Object.freeze({
  id: "outliner", areaId: "b-outliner", selector: ".b-outliner", label: "Структура",
  template: `<section class="b-outliner"></section>`,
});
export default Object.freeze({ ...passport, activate({ node }) { /* … */ } });
```

`mountScopes(root, { host, rootHost })` заменяет `[data-scope-slot="<id>"]` корнем шаблона и ставит ему `data-scope="<id>"`. Нет слота: узел добавляется в первый найденный контейнер из `host` (по умолчанию `#studioContent, main.b-main`), для `placement: "root"` — из `rootHost` (`#appRoot, body`). Два слота одной области, шаблон не с одним корнем или отсутствие контейнера дают `Error`.

## Сборка приложения из паспортов

Источники: движки и области плагинов.

- Движок: `{ id, kind?, plugins?: { scopeDefinitions, loaders, viewContributions, viewportContributions }, load? }`. Поля `scopeDefinitions` и другие допустимы и прямо на движке. `load()` возвращает модуль с реализацией области (для `kind: "scope"`).
- Область плагина: паспорт, который приложение находит само; `requiresEngines` отсекает её, если нужных движков нет. Реализации плагинов приходят загрузчиками `() => import(...)`.

```js
import {
  createScopeRegistry, useScopeRegistry, registerScopeDefinitions,
  registerContributions, loadEnginePlugins, bindScopeImplementations, mountScopes,
} from "framework-preparatorio";

const registry = createScopeRegistry();
const { engines } = registerScopeDefinitions(registry, {
  engines,                              // уже найденные движки
  pluginScopes: [weaponsPassport],
  preferred: ["outliner", "viewport"],  // порядок областей
  engineOrder: ["viewport"],            // порядок движков
});
useScopeRegistry(registry);             // текущий реестр для getScope/listScopes/mountScopes
registerContributions(engines, registry.list());
await loadEnginePlugins(engines);       // plugins.loaders движков
await bindScopeImplementations(registry, { engines, loaders: pluginLoaders });
mountScopes(document);
```

Правила:

- Порядок областей: `scope.order`, иначе индекс в `preferred`, иначе 1000; при равенстве по `id`. Движки: сначала из `engineOrder`, остальные по `id`; повторный `id` движка — ошибка.
- Регистрируются сначала области плагинов, затем области движков; каждая группа сортируется по `preferred`.
- До `bindScopeImplementations` в памяти только паспорта. Модуль без `id` или с `id`, не зарегистрированным в реестре, пропускается.
- Встроенная `viewport3d` включается опцией `builtInScopes: { viewport3d: { enabled: true } }` (см. [Область viewport3d](#область-viewport3d)).

## Доступность элементов управления

Элементы, имеющие смысл только при наличии области, блокируются, пока её нет. Блокировка выставляет `disabled`, `aria-disabled="true"` и `title="Недоступно: <id…>"`; при появлении области прежние значения возвращаются, а попытки приложения менять `disabled` во время блокировки запоминаются и применяются после неё.

```js
import { createScopeAvailability, bindScopeDependencies, listScopes } from "framework-preparatorio";

const availability = createScopeAvailability(["viewport"]);
const release = bindScopeDependencies(listScopes(), availability, document);
availability.setAvailable("control", true);
```

`bindScopeDependencies` привязывает элементы по `dependencies` паспортов и по атрибуту `data-requires-scope="a b"` (разделители: пробел или запятая). Возвращает функцию снятия всех привязок.

## Вклады в меню

Вклад — `{ id, label, selector, description?, requires?, order? }`; `id` в kebab-case, `label` и `selector` непустые, `order` по умолчанию 1000. Реестры: «Вид» (`view`) и меню области (`viewport`). Дубликат `id` — ошибка; список сортируется по `order`, затем `id`. При изменении реестра в браузере на `window` приходит `ui:view-contributions-changed` или `ui:viewport-contributions-changed`.

```js
import { registerViewportContribution } from "framework-preparatorio";
import { initViewportMenu } from "framework-preparatorio/menu";

const unregister = registerViewportContribution(
  { id: "my-settings", label: "Настройки", selector: "#my-settings", order: 20 }, "my-owner");
const menu = initViewportMenu();   // контейнер #viewportHeaderMenuContributions
menu.dispose();                    // узлы возвращаются на места
```

`registerContributions(engines, scopes)` регистрирует `viewContributions` и `viewportContributions` движков и областей. `initViewMenu` работает с контейнером `#viewMenuContributions`. `initMenuContributions` переносит узел, найденный по `selector`, в контейнер, оборачивает его в `<section class="menu-contribution …">` с заголовком и следит за DOM через `MutationObserver`. Узел, уже лежащий в контейнере, не переносится.

## Тулбар и справка

Статичных пунктов нет: всё берётся из паспортов областей.

```js
topbarMenus:    [{ id: "view", label: "Вид", order: 30 }],
topbarSections: [{ id: "viewport-camera", menu: "view", label: "Камера", order: 10,
  items: [{ label: "Вписать", kbd: "Home", action: "fit" }, { separator: true }] }],
help: { label: "Просмотр", template: "<h3>Камера</h3><p>…</p>" },
```

Правила `collectTopbarMenus`:

- Категорию объявили несколько областей (или раздел несёт `menu` общей категории): меню общее, `shared: true`, разделы разделяются чертой и получают заголовок.
- Раздел без `menu` попадает в личное меню области (id = id области). Необъявленная категория берёт подпись области-владельца.
- Категорию нельзя объявить дважды; пустые категории не попадают в результат.
- Пункт содержит не более одной команды из `action`, `pose`, `view`, `env`, `help`; `separator` и `envItems` проверок не проходят. Неверный вклад отклоняет `register`.

```js
import { collectTopbarMenus, toMenuSpec, helpMenuSpec } from "framework-preparatorio/topbar";
import { collectHelpTopics, mountHelp } from "framework-preparatorio/help";

const menus = toMenuSpec(collectTopbarMenus(listScopes()));
const topics = collectHelpTopics(listScopes());
const help = mountHelp(document.querySelector(".b-help-body"), topics);
const helpMenu = helpMenuSpec(topics);   // null, если тем нет
```

`mountHelp` строит вкладки слева и содержимое справа; стрелки вверх/вниз, `Home`, `End` переключают темы. `topic.template` вставляется как HTML, поэтому шаблоны справки должны быть доверенными.

## Загрузка каталога областей

Каркас не обходит файловую систему: хост отдаёт состав областей JSON-ответом.

```js
import { createScopeLoader } from "framework-preparatorio/runtime";

const loader = createScopeLoader({
  endpoint: "/api/scopes", preferred: ["outliner", "viewport"],
  host: "#studioContent", rootHost: "body",
});
await loader.mountScopes();                          // каталог → реестр → разметка
const stop = await loader.activateScopes({ shell }); // bind + activate({ ...context, node, scope })
```

Ответ хоста: `{ scopes: [{ folder, registry, entry, hasEntry, revision, definition? }] }`. `definition` — готовый паспорт, иначе импортируется `registry`. `entry` импортируется, если `hasEntry`. `revision` добавляется к URL как `?scope-revision=…`. `loadScopes` кеширует успех, но не ошибку. Ошибка активации одной области пишется в консоль и не останавливает остальные; `stop()` вызывает полученные из `activate` функции очистки в обратном порядке.

## Оболочка и док

Для `/shell` нужна `uix-preparatorio`; док создаётся ею, каркас определяет правила.

```js
import { initCollapsibleSections, installVirtualDockSizing, installCompactDockSizing,
  createToolCatalogue, installStudioBrowserGestureGuard } from "framework-preparatorio/shell";

initCollapsibleSections({ state, persist });          // состояние: state.viewport.sections
installVirtualDockSizing(dock, widgets);              // ключ: preparatorio.shell.expanded-tab-heights.v1
const { tools, byId, byScope } = createToolCatalogue(registry);
const release = installStudioBrowserGestureGuard({ root: document.body });
```

- `installStudioBrowserGestureGuard` отключает горизонтальный overscroll и отменяет действия по ПКМ и кнопкам «назад/вперёд» на поверхности студии, не останавливая события; в полях ввода контекстное меню остаётся. Возвращает функцию снятия. Системные жесты вне DOM отменить нельзя.
- `createToolCatalogue` строится в момент вызова из `tools` областей; каждому инструменту добавляется `scope`; сортировка по `order` (по умолчанию 10000).

## Ядро приложения

`framework-preparatorio/core`: приложение собирается из модулей и компонентов, перечисленных в конфигурации. Ядро не импортирует модули само.

```js
import { createApplicationFrom, defineModule } from "framework-preparatorio/core";

export const storage = defineModule({
  id: "storage", version: "1.0.0", framework: ">=1.4.0",
  params: { prefix: "app" },
  components: { "storage.db": { factory: () => new Map() } },
  async bootstrap(app) { app.get("storage.db").set("ready", true); },
});

const app = await createApplicationFrom([
  { id: "studio", modules: { storage: () => storage } },
  { params: { storage: { prefix: "demo" } } },
], { env: "dev" });
await app.run((app) => console.log(app.params.get("storage.prefix")));  // demo
await app.dispose();
```

### Жизненный цикл

`created → initializing → initialized → bootstrapping → bootstrapped → disposed`; `init`, `bootstrap`, `dispose` выполняются один раз.

| Шаг | Действие |
| --- | --- |
| `init` | раскрывает записи модулей, проверяет `framework`, строит порядок по `requires`/`optional`, заполняет параметры и контейнер |
| `bootstrap` | запускает модули по порядку; затем, если есть вклады областей, `scopes.compose()`, `bind()` (кроме `scopes.bind: false`), `mount` (если задан); затем шаги `bootstrap` приложения |
| `dispose` | останавливает модули в обратном порядке, освобождает компоненты |

Сбой `bootstrap` откатывает запущенные модули и возвращает состояние `initialized`. События (`app.on(name, handler)`): `beforeInit`, `afterInit`, `beforeBootstrap`, `module:bootstrapped` (`{id, module}`), `afterBootstrap`, `beforeDispose`, `afterDispose`. Модули общаются через события и контейнер.

### Конфигурация приложения

| Поле | Назначение |
| --- | --- |
| `id` | имя приложения (по умолчанию `"app"`) |
| `params` | параметры по ключам модулей |
| `components` | компоненты и переопределения |
| `modules` | `{ id: паспорт \| () => import(...) \| { module, enabled?, params?, components? } }`; ключ равен `id` паспорта |
| `scopes` | `preferred`, `engineOrder`, `builtInScopes`, `engines`, `pluginScopes`, `loaders`, `viewContributions`, `viewportContributions`, `mount` (`true` или `{ root, options }`), `bind`, `current`, `contributions` |
| `bootstrap` | массив id компонентов и функций `(app) => …` |

Приоритет параметров (слабый → сильный): `params` паспорта → `params` приложения → `params` записи модуля. Компоненты: паспорт модуля → `components` записи модуля → `components` приложения. `enabled: false` исключает модуль; модуль, требующий отключённого, — ошибка.

`mergeConfig` сливает простые объекты по ключам, массивы и функции заменяет целиком, `undefined` пропускает, `null` сбрасывает значение. `loadConfig(source, context)` принимает объект, функцию (получает `context`, например `{ env }`), `import()` или массив источников, которые сливаются слева направо.

### Паспорт модуля

`defineModule({ id, version, title?, framework?, requires?, optional?, params?, components?, scopes?, bootstrap?, dispose? })`:

- `id` — kebab-case; `version` — `X.Y.Z`; `framework` — диапазон версии каркаса (`FRAMEWORK_VERSION`).
- `requires`, `optional` — `{ id: диапазон }` или `[id]`. `requires` обязателен для запуска; `optional` влияет на порядок, если модуль включён, и проверяется по версии.
- `components` — ключи вида `<id>.<имя>`.
- `scopes` — `engines`, `pluginScopes`, `loaders`, `viewContributions`, `viewportContributions` (массивы); вклады всех модулей собираются `app.scopes`.
- Ошибки порядка (нет зависимости, несовместимая версия, цикл) собираются в одно сообщение.

Диапазоны: `*`, точная версия, `^`, `~`, `>=`, `<=`, `>`, `<`, `=`; несколько условий через пробел — «И».

### Контейнер компонентов

Определение компонента: функция-фабрика `(deps, container)`, класс (`new Class(config, deps, container)`), `{ factory, inject }`, `{ class, config, inject }`, `{ value }`. `inject` — карта `{ имя: id компонента }`. Компонент общий, пока не указано `shared: false`; круговая зависимость называет цепочку; `Promise` фабрики сохраняется как значение. Переопределить уже созданный компонент нельзя. При `dispose` у созданных компонентов вызывается `dispose()` или `destroy()` в обратном порядке создания. В контейнере всегда есть `app`, `events`, `params`, `scopes`.

## Область viewport3d

Необязательная базовая область 3D-просмотра: сцена, рендерер, камера, изменение размера, цикл кадров, плагины, режимы, навигация, графика, окружения. Three.js приложение передаёт параметром `THREE`; пакет его не импортирует. По умолчанию область не регистрируется и WebGL-контекст не создаёт.

### Включение

```js
import * as THREE from "three";
import { createCustomSelect, syncRangeFill } from "uix-preparatorio";
import "uix-preparatorio/styles.css";
import "framework-preparatorio/scopes/viewport3d/styles.css";
import { createScopeRegistry, registerScopeDefinitions, mountScopeNodes } from "framework-preparatorio";

const registry = createScopeRegistry();
registerScopeDefinitions(registry, { builtInScopes: { viewport3d: { enabled: true } } });
mountScopeNodes(registry, document);
const dispose = registry.get("viewport3d").activate({
  node: document.querySelector("[data-viewport3d-scope]"),
  viewport3d: { THREE, ui: { createCustomSelect, syncRangeFill },
    onReady(viewport) { viewport.camera.position.z = 4; } },
});
// dispose() освобождает всё созданное
```

Контейнеру сцены нужен задан размер. `builtInScopes.viewport3d.enabled !== true` не регистрирует область; если приложение регистрирует свой паспорт с `id: "viewport3d"`, настройка включает или исключает его, и шаблон, селектор и инструменты сохраняются. `createViewport3DScope({ enabled: true, scope })` возвращает паспорт (без `enabled: true` — `null`); `id` менять нельзя.

Конфигурация `activate({ node, viewport3d })`:

| Поле `viewport3d` | Назначение |
| --- | --- |
| `THREE` | Three.js хоста (обязательно) |
| `options` | параметры `createViewport3D` (кроме `THREE`) |
| `plugins` | плагины runtime |
| `onReady(viewport)` | после создания, до запуска цикла |
| `loop` | `false`: кадр по требованию; функция `(viewport, time)`: свой цикл; иначе `viewport.render()` каждый кадр |
| `ui` | `{ createCustomSelect, syncRangeFill }` из `uix-preparatorio` |
| `modeOptions`, `graphicsOptions`, `environmentOptions`, `settingsOptions`, `shadingOptions`, `classes` | передаются в `mountViewportChrome` |
| `orbit`, `orbitOptions` | `orbit: false` отключает ввод орбиты; опции `createViewportOrbit` |
| `navigationOptions` | `{ isEnabled, fitObject }` |
| `status` | `false` отключает строку состояния; иначе параметры `mountViewportStatus` |
| `characterFocus` | `{ getAnchor?, isPreview?, isControlMode?, subscribePreview? }` включает `createViewportCharacterFocus` |
| `invalidate` | вызывается при запросе нового кадра |

Возвращённая функция имеет свойства `viewport3d`, `modes`, `graphics`, `environment`, `display`, `shading`, `status`, `orbit`, `navigation`. При ошибке запуска ресурсы освобождаются. Встроенная область содержит шапку с режимом `view` («Просмотр») и инструментом `orbit` («Обзор»), навигацию (кнопки масштаба, «Вписать», полный экран, роза осей), меню настроек с группами «Окружение», «Отображение», «Графика» и строку состояния.

### Runtime без разметки

```js
import { createViewport3D } from "framework-preparatorio/scopes/viewport3d";

const viewport = createViewport3D({
  THREE, container: document.querySelector("#canvas-host"),
  cameraOptions: { kind: "perspective", args: [34, 1, 0.1, 100] },
  rendererOptions: { antialias: true },
  scopes: ["viewport3d", "properties"], apis: { color: 0x54c7a9 },
});
viewport.registerPlugin({
  id: "example-mesh",
  requires: { scopes: ["properties"], apis: ["color"] },
  activate({ viewport, apis, defer }) {
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial({ color: apis.color });
    const mesh = new THREE.Mesh(geometry, material);
    viewport.scene.add(mesh);
    defer(() => { mesh.removeFromParent(); geometry.dispose(); material.dispose(); });
    return { api: { mesh } };
  },
});
viewport.onResize(({ width, height }) => { viewport.camera.aspect = width / height; viewport.camera.updateProjectionMatrix(); });
viewport.observeResize();
viewport.start(() => viewport.render(), { driver: "renderer" });
// viewport.dispose();
```

Параметры `createViewport3D`: `THREE`, `container` | `canvas` | `renderer` (нужен один), `scene`, `camera` или `cameraOptions: { kind: "perspective" | "orthographic", args }`, `rendererOptions`, `renderer`, `ownRenderer`, `pixelRatio`, `maxPixelRatio` (2), `configure({ THREE, scene, camera, renderer, canvas })`, `retryWithoutAntialias`, `ignoreZeroSize`, `scopes`, `apis`, `activeObject`.

Рендерер и canvas, переданные снаружи, остаются у хоста; `ownRenderer: true` передаёт владение. Геометрию, материалы и текстуры плагина освобождает плагин через `defer`.

Плагин: `{ id, requires?: { scopes, apis, plugins }, activate }`; `id` — kebab-case. `activate({ viewport, scopes, apis, signal, defer })` вызывается синхронно, возвращает `{ api? }`. Плагин с отсутствующей зависимостью ждёт её; при потере зависимости зависимые плагины останавливаются, при возврате запускаются снова. `signal` отменяется при очистке, `defer`-функции вызываются в обратном порядке, в том числе при исключении. Дубликаты и циклы — ошибка.

Объект `viewport`: `scene`, `camera`, `renderer`, `canvas`, `container`, `THREE`, `render()`, `resize()`, `observeResize({ window?, immediate? })`, `disconnectResize()`, `onResize(fn, { phase })`, `onRender(fn, { phase })`, `start(callback, { driver: "raf" | "renderer" })`, `stop()`, `activeObject`, `setActiveObject(object | null)`, `onActiveObjectChange(fn)`, `setRenderPipeline(fn)`, `onDispose(fn)`, `registerPlugin(s)`, `unregisterPlugin(id)`, `getPlugin(id)`, `listPlugins()`, `setApi(name, value)`, `setScopeAvailable(id, bool)`, `scopes`, `disposed`, `dispose()` (повторный вызов безопасен). Одновременно работает один цикл `start`. `viewport.render()` обязателен: прямой `renderer.render()` обходит хуки и постобработку.

### Режимы и инструменты

`createViewportModes({ modes, tools, initialMode, initialTool, onModeChange, onToolChange, onChange })` не зависит от DOM. Единственный встроенный режим — `view` с инструментом `orbit`; их нельзя удалить или выключить. Режим: `{ id, label, tools, defaultTool, description?, available? }`. Состояние — `modes.value` (`{ mode, tool }`), подписка `subscribe`; методы `setMode`, `setTool`, `setAvailable`, `removeMode`, `registerMode`, `registerTool`. `onModeChange` и `onToolChange` могут вернуть `false`, чтобы отклонить переход. Меняйте режим через `setMode`, а не через DOM. `mountViewportModes({ modes, modeHost, toolHost, ui })` строит селект режима и кнопки инструментов.

### Камера и навигация

- `createViewportOrbit(viewport, { target, onChange, isEnabled, minDistance = 0.05, maxDistance = 1000, input = true })`: вращение, перемещение, масштаб, клавиатура и жесты для перспективной и ортографической камер; `dispose()` обязателен.
- `mountViewportNavigation({ root, viewport, orbit, invalidate, isEnabled, fitObject })` возвращает `setView`, `fit`, `zoom`, `resetBase`, `sync`, `dispose`. Виды: X/Y/Z — справа/сверху/спереди, `Numpad 1/3/7` и `Ctrl+1/3/7` — прямые и обратные, `Numpad 5` — перспектива, `Home` — вписать; процент показывает масштаб от первоначального положения. Вписывание учитывает видимые mesh/points/line, кроме сетки; исключить объект с потомками: `object.userData.viewport3dExcludeFromFit = true`; выбрать объект: `fitObject` (объект или функция). Пустая сцена не меняет камеру.
- `mountViewportGizmo({ host, THREE, camera, setView, isEnabled, subscribe })` — роза осей; `host` содержит `[data-gizmo-center]`; `subscribe(place)` возвращает отписку.
- `createViewportCharacterFocus({ camera, controls, getAnchor(out), element, isPreview, isControlMode, onChange })` — политика камеры «следовать за персонажем»: методы `selectionChanged()`, `previewChanged()`, `modeChanged()`, `update()` (каждый кадр редактора), `dispose()`. В режиме управления камера сдвигается вместе с целью, панорамирование отключено; ПКМ-перетаскивание (при `element`) меняет только вертикальное смещение кадра. Персонажей приложения контроллер не хранит.

### Графика

`createViewportGraphics(viewport, { settings, defaults, onChange, invalidate, canSample, shadowAdapter, globalLightingAdapter, additionalMaterials, aoOptions })` управляет реальным рендерером: плотность и масштаб, адаптивное разрешение, экспозиция, тональное отображение, цветовое пространство, тени, анизотропия, FOV, глобальное освещение, AO.

Настройки по умолчанию (`VIEWPORT3D_GRAPHICS_DEFAULTS`): `exposure 1.08`, `toneMapping 'aces'`, `colorSpace 'srgb'`, `shadow 'auto'`, `shadowType 'pcf'`, `shadowAdjust false`, `shadowBias -0.00015`, `shadowNormalBias 0.005`, `shadowRadius 1`, `renderScale 1`, `maxPixelRatio 2`, `adaptiveResolution false`, `adaptiveTarget 60`, `anisotropy 'source'`, `cameraFov 45`, `cameraFar 0`, `ao false`, `aoStrength 50`, `aoRadius 1.5`, `aoHalfRes false`, `aoCharacters false`, `aoDynamic false`, `globalLighting true`, `globalLightingIntensity 1`. Неверные значения приводятся к допустимым (`normalizeViewportGraphics`).

- Контроллер: `value` (копия настроек), `snapshot()`, `set(patch)`, `reset()`, `refresh()` (вызывать после замены модели, материалов или света), `subscribe(fn)`, `dispose()`. `onChange(settings, reason)` отдаёт значения для сохранения хостом. С `loop: false` передавайте `invalidate`.
- Тени: `shadow` — `off`, `auto` или размер `512`…`8192`; размер ограничен `viewportHardwareLimits(renderer)`. `auto` использует `ViewportDynamicShadowQuality`: оценка по размеру теневого объёма, дистанции и высоте экрана, снижение при устойчивой нагрузке (эвристика по интервалам кадров, не гарантия FPS). Свой контроль подключается через `shadowAdapter` (`setQuality(size | null)`, `snapshot()`, `minSize?`, `resetAdjust?`); два авто-контроллера на одном источнике не запускайте. `soft` заменяется на `pcf`, если `PCFSoftShadowMap` отсутствует в Three.js хоста.
- Глобальное освещение: без адаптера контроллер сам управляет `scene.environment` и `scene.environmentIntensity` (0–3) и возвращает исходные значения при `dispose()`; с `globalLightingAdapter` (`setEnabled`, `setIntensity`, `snapshot?`) делегирует ему.
- MSAA и другие параметры контекста только показываются: изменить их без пересоздания контекста нельзя. FOV недоступен для ортографической камеры.
- `viewportRendererInfo(renderer)` различает `software`, `reported` и `unknown`. `createAdaptiveResolution({ min = 0.6 })` — адаптивное разрешение; замеры учитывают только вызовы `viewport.render()` и пропускают кадры, для которых `canSample()` вернул `false`. `setViewportShadowMapEnabled(renderer, scene, enabled, { additionalMaterials })`.
- Контроллер не владеет геометрией, светом и материалами; `dispose()` снимает подписки и возвращает анизотропию.

**AO.** По умолчанию выключен (как и участие персонажей и динамических объектов); статическая геометрия участвует при включённом AO. Используется GTAO с маской по глубине кадра. Пакет не импортирует `three`: addons передаются из того же экземпляра Three.js, что и сцена. Работает только на WebGL2 с перспективной камерой и Three.js r186/r187; иначе интерфейс показывает, что AO недоступен.

```js
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createViewportGraphics, setViewportAoCategory } from "framework-preparatorio/scopes/viewport3d";

setViewportAoCategory(characterRoot, "character");   // 'character' | 'dynamic' | 'static' | 'exclude' | null
const graphics = createViewportGraphics(viewport, {
  aoOptions: { addons: { EffectComposer, RenderPass, GTAOPass, OutputPass },
    getUnitsPerMeter: () => 1, classify: (object) => undefined },
});
```

Категория дочернего узла приоритетнее категории предка; `exclude` (и `userData.excludeFromAO`) исключает узел всегда; скиннованные меши без метки считаются персонажами; прозрачные материалы без записи глубины, линии, точки и спрайты исключаются. Через `mountViewportChrome` и `activateViewport3DScope` те же опции передаются как `graphicsOptions.aoOptions`.

### Окружения и отображение

Встроенная карта одна: `studio` (`BASE_MAP_ID`) — тёмная сцена с бесконечной сеткой. Её нельзя выключить или заменить плагином.

`createViewportEnvironments(viewport, { environments, gridVisible, studioGrid, studioColors, getGridFocus, display, preserveBackground, createContext, afterMount, invalidate, onError })` возвращает `currentId`, `current`, `lastError`, `grid`, `gridWanted`, `setGrid(bool)`, `list()`, `listAll()`, `register(descriptor)`, `set(id)`, `setEnabled(id, bool)`, `update(dt)`, `onChange(fn)`, `dispose()`. Переключения сериализованы, устаревшие результаты отбрасываются; при ошибке адаптер возвращается к `studio` и вызывает `onError`.

Цвета студии (`environmentOptions.studioColors`): `background`, `pedestal`, `pedestalVisible`, `grid: { major, minor, … }`. Без пьедестала и сетки: `environmentOptions: { gridVisible: false, studioColors: { pedestalVisible: false } }`. `getGridFocus()` может вернуть Object3D, `{ x, z }` или `[x, y, z]`: вокруг фокуса сетка метровая, дальше — получасовая.

Карты находятся при сборке через `import.meta.glob`:

```js
import { discoverViewportEnvironments, mountViewportChrome } from "framework-preparatorio/scopes/viewport3d";

const manifests = import.meta.glob("/src/plugins/worlds/*/manifest.json", { eager: true, import: "default" });
const entries = import.meta.glob("/src/plugins/worlds/*/*.js");
const environments = discoverViewportEnvironments({ manifests, entries });
const chrome = mountViewportChrome({ root, viewport, ui, environmentOptions: { environments } });
```

Манифест: `{ "kind": "world", "id": "room", "label": "Комната", "entry": "room.js", "order": 2 }` (`kind`: `world` или `environment`; `entry` по умолчанию `world.js`, пути за пределы папки отвергаются). Модуль карты экспортирует `mount(ctx)`, при желании `update(dt, ctx)` и `dispose()`. `ctx`: `THREE`, `scene`, `camera`, `renderer`, `signal`, `add(object)`, `own(cleanup)`, `look(options)`, `contributeDisplay(item)`, `reload()`. `add` удаляет объект из сцены при размонтировании, но геометрию и материалы освобождает карта через `own`; асинхронный код проверяет `signal.aborted`; необработанная ошибка `mount` откатывает карту. Хост может расширить `ctx` через `createContext(base)` и `afterMount(ctx, module)`.

Параметры карты: модуль экспортирует `settingsSchema` (`{ key, label, type: "toggle" | "range" | "select", default, min?, max?, step?, options? }`), `getSettings(ctx)` и `updateSettings(partial, ctx)`. Поля появляются в группе «Отображение», пока карта активна; значения хранятся в `localStorage` отдельно для каждой карты.

`createViewportDisplay()` — реестр переключателей `{ id, label, get, set, order?, description? }`: `register(item)` возвращает функцию удаления, `refresh()` синхронизирует значения. `contributeStudioGrid({ display, environment, get, set, inputId })` добавляет «Сетка пола» только при активной студии. Карте передавайте `display`, если ей нужны вклады.

### Меню настроек и вклады

Группы «Окружение», «Отображение», «Графика» сворачиваются независимо; сброс графики сбрасывает только графику. Вклады `viewportContributions` создают дополнительные группы после встроенных; регистрировать их можно до и после монтирования, узел при удалении вклада или закрытии области возвращается на место. Один узел не может принадлежать двум меню. `settingsOptions: { sections, onSectionChange }` позволяет сохранять состояние групп под ключами `viewport3d-environment`, `viewport3d-display`, `viewport3d-graphics`.

`mountViewportChrome({ root, viewport, modeOptions, graphicsOptions, environmentOptions, settingsOptions, shadingOptions, modes, graphics, environment, display, classes, ui })` заполняет шапку, инструменты и меню готовыми контроллерами и возвращает `{ modes, graphics, display, environment, shading, settings, contributions, dispose }`. Шаблоны: `VIEWPORT3D_HEADER_TEMPLATE`, `VIEWPORT3D_TOOLS_TEMPLATE`, `VIEWPORT3D_TEMPLATE`. Слот `[data-v3d-object-host]` перед `[data-v3d-mode-host]` предназначен для селектора активного объекта хоста. Выпадающие списки и меню настроек переносятся в `document.body`; Escape закрывает сначала вложенный список, затем панель. `viewport.dispose()` вызывает очистку шапки автоматически.

`mountViewportGraphics({ host, graphics, ui, legacyIds, sections, onSectionChange, retryGpu, onProfile })` встраивает поля графики в собственный контейнер; `mountViewportSettings({ host, environment, display, graphics, ui, … })` — всё меню. Результат содержит `containsPopup(target)` и `closeSelects()` для внешних панелей (для `click` используйте `event.composedPath()`). `retryGpu` — функция хоста, вызываемая кнопкой повторного запроса GPU; успех зависит от браузера и драйвера.

### Тема

`viewport3d.css` задаёт только геометрию и правила работы (расположение сцены, слотов, gizmo, скрытие). Цвета, шрифты, рамки и состояния кнопок задаёт приложение. Классы приложения добавляются слотами `classes` в `activate` или `mountViewportChrome({ classes })`; значение — строка или массив строк. Классы применяются и к элементам, появившимся позже, и снимаются при `dispose`. Слоты: `scope`, `header`, `modeHost`, `navigation`, `navigationButton`, `settingsMenu`, `settingsToggle`, `settingsPanel`, `stage`, `toolHost`, `tool`, `gizmo`, `gizmoAxis`, `gizmoCenter`, `section`, `sectionHeading`, `sectionToggle`, `sectionActions`, `sectionBody`, `graphics`, `displayItem`, `environmentOption`, `contribution`, `contributionTitle`. Если класс приложения скрывает popup через `display: none`, добавьте в тему правило показа для `:not([hidden])`.

### Поверхность, каркас и скелет

Режимы заливки, каркаса и скелета активного объекта подключает `mountViewportShading({ root, viewport, getObject, invalidate, onChange })` (по умолчанию объект — `viewport.activeObject`). Скелет доступен, если у объекта есть кости. Режим каркаса использует временные клоны материалов и восстанавливает их при смене выбора и `dispose`. `shadingOptions: false` в `mountViewportChrome` отключает эти кнопки.

`createViewportSkeleton({ THREE, scene, root })` рисует кости как цветные сферы и линии; методы `update()` (после анимации), `setRoot()`, `dispose()`; в `update` можно передать `weight`, `selectedId`, `interactiveBones`, `colorOf`. Обработчиков указателя и своего цикла нет. `classifyBoneGroup(name)`, `boneSide(name)`, `boneGroupColor(name)`, `summarizeBoneGroups(bones)`, `BONE_GROUP_COLORS`, `BONE_GROUP_LABELS` относят кости к группам.

### Строка состояния

Шаблон содержит `[data-v3d-status]`; `activateViewport3DScope` подключает её автоматически. По умолчанию выводятся FPS отрисовки этого viewport и мировые XYZ активного объекта (`—`, пока данных нет).

```js
import { mountViewportStatus } from "framework-preparatorio/scopes/viewport3d";

const status = mountViewportStatus({
  root: node.querySelector("[data-v3d-status]"), viewport,
  layers: [{ groups: [{ id: "scene", row: 0, side: "left", order: 20, separator: " · " }],
    items: [{ id: "name", group: "scene", text: ({ activeObject }) => activeObject?.name ?? "Нет выбора" }] }],
  getContext: () => ({ engine }),
});
const remove = status.addLayer({ items: [{ id: "extra", group: "scene", order: 30, text: "Дополнительно" }] });
status.update();   // при изменении данных без отрисовки
```

Слой — `{ groups, items }`. Элементы и группы объединяются по kebab-case `id`, позднее поле перекрывает раннее; `{ id, remove: true }` удаляет запись, `enabled: false` скрывает; повторный `id` внутри слоя — ошибка. Размещение: `row` (меньше — выше), `side` (`left` | `right`), `order`; по умолчанию `row 0, side 'left', order 0`. Чтобы унаследованный элемент подчинился группе, сбросьте его размещение: `{ id: "fps", group: "scene", row: null, side: null }`. `text`, `title`, `visible` — значение или функция `({ viewport, activeObject, fps, ...getContext() })`; текст выводится без HTML. Параметры: `layers`, `defaults` (`VIEWPORT3D_STATUS_DEFAULTS`: `position` и `fps`), `getActiveObject`, `getContext`, `interval` (200 мс), `now`, `onError`; методы `update`, `addLayer`, `dispose`. `composeViewportStatus(...layers)` объединяет слои.

## Справочник API

Пути относительно `framework-preparatorio`; «корень» — импорт без подпути.

### Реестр областей (`/scopes`, корень)

| Экспорт | Назначение |
| --- | --- |
| `createScopeRegistry()` | реестр `{ register(passport), bind(implementation), get(id), list() }` |
| `mountScopeNodes(registry, root = document, { host, rootHost })` | заменить слоты корнями шаблонов |
| `useScopeRegistry(registry)` | назначить текущий реестр; `TypeError` без аргумента |
| `getScopeRegistry()` | текущий реестр |
| `getScope(id)` | область текущего реестра или `null` |
| `listScopes()` | области текущего реестра |
| `mountScopes(root, options)` | `mountScopeNodes` для текущего реестра |
| `bindScopes(registry, loaders)` | связать модули загрузчиков с паспортами; возвращает id связанных |
| `createScopeAvailability(initial = [])` | `{ has, setAvailable, bind(node, requires), refresh, onChange }` |
| `bindScopeDependencies(scopes, availability, root = document)` | привязать элементы по `dependencies` и `data-requires-scope`; возвращает снятие |

### Вклады (`/contributions`, корень)

| Экспорт | Назначение |
| --- | --- |
| `createMenuContributionRegistry(group = "view")` | реестр `{ register(input, owner) → снятие, list(), get(id), subscribe(fn) }` |
| `createViewContributionRegistry()`, `createViewportContributionRegistry()` | реестры групп `view` и `viewport` |
| `registerViewContribution(c, owner)`, `listViewContributions()`, `getViewContribution(id)`, `subscribeViewContributions(fn)` | общий реестр «Вид» |
| `registerViewportContribution(c, owner)`, `listViewportContributions()`, `getViewportContribution(id)`, `subscribeViewportContributions(fn)` | общий реестр области просмотра |
| `normalizeMenuContribution(input, group, owner)`, `normalizeViewContribution(input, owner)` | замороженный `{ id, group, label, description, selector, owner, requires, order }` |

### Сборка (`/composition`, корень)

| Экспорт | Назначение |
| --- | --- |
| `createScopeOrder(preferred = [])` | `{ rank, compare }` |
| `sortEngines(engines, order = [])` | движки в порядке; дубликат `id` — ошибка |
| `availablePluginScopes(pluginScopes, engines)` | области, чьи `requiresEngines` есть среди движков |
| `registerScopeDefinitions(registry, { engines, pluginScopes, preferred, engineOrder, builtInScopes })` | зарегистрировать паспорта; возвращает `{ engines, scopes }` |
| `registerContributions(engines, scopes)` | разложить вклады по реестрам; возвращает id |
| `loadEnginePlugins(engines)` | вызвать `plugins.loaders` движков |
| `bindScopeImplementations(registry, { engines, loaders })` | связать реализации плагинов и движков с `kind: "scope"` |

### Ядро (`/core`, корень)

| Экспорт | Назначение |
| --- | --- |
| `createApplication(config, { frameworkVersion })` | приложение: `id`, `params`, `events`, `container`, `state`, `modules`, `scopes`, `get(id)`, `has(id)`, `module(id)`, `isEnabled(id)`, `on`, `once`, `init()`, `bootstrap()`, `run(main)`, `dispose()` |
| `createApplicationFrom(source, context, options)` | то же из источников конфигурации (`loadConfig`) |
| `APPLICATION_STATES` | список состояний |
| `defineModule(definition)` | проверить и заморозить паспорт модуля |
| `resolveModuleOrder(modules, { disabled })` | порядок запуска |
| `createContainer()` | `{ set, alias, get, has, isCreated, ids, createdIds, dispose }` |
| `createEventBus()` | `{ on, off, once, has, emit, emitAsync, clear }`; ошибки обработчиков собираются после обхода |
| `createScopeComposer({ modules, config, registry })`, `hasScopeContributions(modules, config)` | сборка областей из вкладов: `compose()`, `bind()`, `mount(root, options)`, `composed`, `bound` |
| `mergeConfig(...configs)`, `defineConfig(config)`, `loadConfig(source, context)`, `getPath(object, path, fallback)`, `createParams(initial)` | конфигурация; `params`: `get`, `has`, `all`, `defaults`, `override` |
| `parseVersion`, `compareVersions`, `satisfies(version, range = "*")`, `FRAMEWORK_VERSION` | версии |

### Тулбар, справка, загрузчик

| Экспорт | Путь | Назначение |
| --- | --- | --- |
| `validateTopbarMenus(scope)`, `validateTopbarSections(scope)` | `/topbar` | проверка вкладов; `true` или `Error` |
| `collectTopbarMenus(scopes)` | `/topbar` | `[{ id, label, order, shared, sections }]` |
| `toMenuSpec(menus)` | `/topbar` | плоский список `[{ id, label, shared, items }]` |
| `topbarActions(menus)` | `/topbar` | отсортированные `action` всех пунктов |
| `helpMenuSpec(topics, { order = 900 })` | `/topbar` | меню «Справка» или `null` |
| `validateHelp(scope)`, `collectHelpTopics(scopes)` | `/help` | проверка и сбор тем `[{ id, label, order, template }]` |
| `mountHelp(host, topics)` | `/help` | `{ show(id), active(), topics(), dispose() }` |
| `createScopeLoader(options)` | `/runtime` | `{ registry, loadScopes, importScopeModule, listScopes, getScope, listTools, listViewportContributions, mountScopes, activateScopes, listTopbarMenus, listHelpTopics, listTopbarSpec }`; параметры `endpoint = "/api/scopes"`, `preferred = []`, `host`, `rootHost`, `fetch` |
| `versionedModuleUrl(url, revision)` | `/runtime` | URL с `scope-revision` |
| `importScopeUrl(url)` | `/runtime` | импорт с одним повтором по `scope-retry`; первая ошибка в `cause` |

### Меню и оболочка

| Экспорт | Путь | Назначение |
| --- | --- | --- |
| `initMenuContributions({ root, hostSelector, list, eventName, classPrefix })` | `/menu` | `{ sync, dispose }`; `TypeError` без обязательных параметров; без контейнера — пустой контроллер |
| `initViewMenu({ root, hostSelector = "#viewMenuContributions" })` | `/menu` | меню «Вид» |
| `initViewportMenu({ root, hostSelector = "#viewportHeaderMenuContributions" })` | `/menu` | меню области просмотра |
| `initCollapsibleSections({ root, state, persist, scope = "viewport" })` | `/shell` | сворачиваемые секции; состояние в `state[scope].sections` |
| `installVirtualDockSizing(dock, widgets, options)` | `/shell` | высоты раскрытых вкладок; `options`: `storageKey`, `collapseEvent = "ui:collapse-changed"`, `resetEvent = "ui:layout-reset"`, `legacyHeight` |
| `installCompactDockSizing(dock, widgets)` | `/shell` | компактная раскладка |
| `createToolCatalogue(registry, { order })` | `/shell` | `{ tools, byId, byScope }` |
| `installStudioBrowserGestureGuard({ root })` | `/shell` | защита от браузерных жестов; возвращает снятие |

`/browser` содержит все экспорты корня, `/menu`, `/shell`, `/topbar`, `/help`, `/runtime`.

### viewport3d (`/scopes/viewport3d`)

В корень входят `createViewport3D`, `VIEWPORT3D_ID`, `VIEWPORT3D_SCOPE`, `createViewport3DScope`, `activateViewport3DScope`, режимы (`VIEWPORT3D_VIEW_MODE`, `VIEWPORT3D_ORBIT_TOOL`, `createViewportModes`, `mountViewportModes`), графика (`VIEWPORT3D_GRAPHICS_DEFAULTS`, `normalizeViewportGraphics`, `viewportHardwareLimits`, `createAdaptiveResolution`, `createViewportGraphics`, `setViewportShadowMapEnabled`), шаблоны и `mountViewportGraphics`, `mountViewportChrome`, `createViewportOrbit`, `createViewportCharacterFocus`. Остальное — только из `/scopes/viewport3d`.

| Группа | Экспорты |
| --- | --- |
| Runtime | `createViewport3D(options)`, `VIEWPORT3D_ID` (`"viewport3d"`) |
| Область | `VIEWPORT3D_SCOPE`, `createViewport3DScope({ enabled, scope })`, `activateViewport3DScope({ node, viewport3d })` |
| Режимы | `VIEWPORT3D_VIEW_MODE`, `VIEWPORT3D_ORBIT_TOOL`, `createViewportModes(options)`, `mountViewportModes(options)` |
| Графика | `VIEWPORT3D_GRAPHICS_DEFAULTS`, `normalizeViewportGraphics(input, defaults)`, `viewportHardwareLimits(renderer)`, `viewportRendererInfo(renderer)`, `createAdaptiveResolution(options)`, `createViewportGraphics(viewport, options)`, `setViewportShadowMapEnabled(renderer, scene, enabled, options)` |
| AO и тени | `createViewportAmbientOcclusion(viewport, { addons, classify, getUnitsPerMeter, options })`, `setViewportAoCategory(object, category)`, `ViewportDynamicShadowQuality`, `SHADOW_SIZES`, `viewportShadowHardwareCeiling(renderer, maxSize)` |
| Интерфейс | `VIEWPORT3D_HEADER_TEMPLATE`, `VIEWPORT3D_TOOLS_TEMPLATE`, `VIEWPORT3D_TEMPLATE`, `mountViewportChrome`, `mountViewportSettings`, `mountViewportGraphics`, `mountViewportSection({ host, key, label, sections, onSectionChange, className })`, `mountViewportClasses({ root, panel, classes })` |
| Заливка и скелет | `VIEWPORT3D_SHADING_TEMPLATE`, `mountViewportShading`, `createViewportSkeleton`, `BONE_GROUP_COLORS`, `BONE_GROUP_LABELS`, `boneSide`, `classifyBoneGroup`, `boneGroupColor`, `summarizeBoneGroups` |
| Состояние | `VIEWPORT3D_STATUS_DEFAULTS`, `VIEWPORT3D_STATUS_TEMPLATE`, `composeViewportStatus`, `mountViewportStatus` |
| Отображение | `createViewportDisplay`, `mountViewportDisplay({ host, display, sections, onSectionChange })`, `contributeStudioGrid` |
| Окружения | `BASE_MAP_ID`, `BASE_MAP_GRID_PALETTE`, `isBaseMap(id)`, `createBaseMapGrid(THREE, scene, options)`, `studioMap`, `BUILTIN_VIEWPORT_ENVIRONMENTS`, `createGridFloorClass(THREE)`, `normalizeViewportEnvironment(spec, { builtIn })`, `discoverViewportEnvironments({ manifests, entries })`, `createViewportEnvironments(viewport, options)`, `mountViewportEnvironment({ host, environment, sections, onSectionChange, onSelect, legacyIds })` |
| Камера | `createViewportOrbit`, `createViewportCharacterFocus`, `mountViewportGizmo`, `mountViewportNavigation`, `VIEWPORT3D_VIEW_DIRECTIONS` |

## Тесты

```bash
npm test
```

Запускает `tests/*.test.js` через `node:test`; файлы называются по областям проверки: `core-*` (приложение, модули, контейнер, конфигурация, области), `runtime-loader` (загрузчик каталога областей и его тестовый `fetch`), `viewport3d-*` (runtime, область, режимы, навигация, орбита, графика, окружения, строка состояния, скелет, меню), `studio-browser-gestures`. Часть тестов `viewport3d-*` и `studio-browser-gestures` требует DOM из `jsdom` (devDependency); без установленного `jsdom` они не запускаются, остальные работают без DOM и сети. Файлы `tests/*.browser.cjs` — ручные браузерные проверки через Playwright; в `npm test` не входят.

Правило проверки версии: `FRAMEWORK_VERSION` должен совпадать с `version` в `package.json` (проверяется тестом `core-application`).
