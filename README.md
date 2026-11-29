# framework-preparatorio

Каркас интерфейса редактора на областях (scope). Область описывается паспортом
(id, зона дока, селектор, HTML-шаблон, инструменты, вклады в меню и справку) и
связывается с реализацией по `id`. Из паспортов собираются разметка, каталог
инструментов, меню тулбара и справка. Ядро приложения (`/core`) подключает
модули и компоненты по конфигурации. Необязательная область `viewport3d`
даёт 3D-просмотр на переданном хостом Three.js.

![Док с областями, меню «Вид» и панели](docs/images/demo.png)

## Требования

- Node.js >= 20, ES-модули.
- `uix-preparatorio` >= 2.0.3 (peer, необязательный): нужен для `/shell`,
  `/browser` и интерфейса `viewport3d`.
- `three` нужен только для `viewport3d`; его передаёт приложение.

## Установка

```bash
npm install git+https://github.com/Kilyakus/framework-preparatorio.git
npm test
```

## Пример

```js
import { createScopeRegistry, registerScopeDefinitions, useScopeRegistry,
  bindScopeImplementations, mountScopes } from "framework-preparatorio";

const outliner = Object.freeze({
  id: "outliner", areaId: "b-outliner", selector: ".b-outliner", label: "Структура",
  template: `<section class="b-outliner"><h3>Структура</h3></section>`,
});

const registry = createScopeRegistry();
const engines = [{ id: "outliner", kind: "scope", plugins: { scopeDefinitions: [outliner] },
  load: async () => ({ default: { ...outliner, activate: ({ node }) => console.log("готово", node) } }) }];

registerScopeDefinitions(registry, { engines });
useScopeRegistry(registry);
await bindScopeImplementations(registry, { engines });
mountScopes(document);   // [data-scope-slot="outliner"] или #appRoot / main.b-main
```

## Точки входа

| Импорт | Содержимое | Нужен DOM / uix |
| --- | --- | --- |
| `framework-preparatorio` | реестр областей, вклады, сборка, ядро, `viewport3d` | нет |
| `/core` | приложение, модули, контейнер, события, конфигурация | нет |
| `/scopes`, `/contributions`, `/composition` | части корневого API | нет |
| `/topbar`, `/help`, `/runtime` | меню тулбара, справка, загрузчик каталога областей | нет |
| `/menu` | перенос узлов-вкладов в меню | DOM |
| `/shell` | секции, раскладка дока, каталог инструментов | DOM, `uix-preparatorio` |
| `/browser` | всё перечисленное в одном входе | DOM, `uix-preparatorio` |
| `/scopes/viewport3d` | область 3D-просмотра и её контроллеры | Three.js хоста |
| `/scopes/viewport3d/styles.css` | стили `viewport3d` | браузер |

## Документация

- [docs/INSTRUCTION.md](docs/INSTRUCTION.md) — использование, расширение, справочник API.
- [docs/ARC-INSTRUCTION.md](docs/ARC-INSTRUCTION.md) — структура проекта.

## Лицензия

[MIT](LICENSE), © 2026 Kilyakus.
