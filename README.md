# opencode-widgets

Плагин для **OpenCode TUI (v2)**: агент отвечает не только текстом — рисует цветные inline-виджеты прямо в ленте чата и открывает нативные интерактивные формы выбора/ввода внутри OpenCode. Без браузера, без внешних сервисов и без зависимостей.

- `ask_user` — интерактивные формы: `select`, `multiselect`, `text`, `number`, `confirm`.
- ```` ```ui ```` блоки — схемы, графики, дашборды, таблицы, выбор вариантов, callout'ы и бейджи, отрисованные в терминале.
- Автоподсказка модели: плагин сам добавляет в системный промпт правила, когда звать `ask_user` и как писать `ui`-блоки.
- `AGENTS.md` — глобальные guidelines, которые можно положить в `~/.config/opencode/AGENTS.md`, чтобы агент рисовал схемы по умолчанию в любом проекте.

## Требования

- OpenCode **2.x** (TUI plugin API; проверено на 2.6.6).
- Терминал с Unicode и 24-битным цветом (Windows Terminal, iTerm2, Kitty, WezTerm и т.п.).

## Установка

### 1. Склонировать плагин в глобальную папку плагинов

**Windows (PowerShell):**

```powershell
git clone https://github.com/ctrl-fisht/opencode-widgets "$env:USERPROFILE\.config\opencode\plugins\opencode-widgets"
```

**macOS / Linux:**

```bash
git clone https://github.com/ctrl-fisht/opencode-widgets ~/.config/opencode/plugins/opencode-widgets
```

Папка в `~/.config/opencode/plugins/` подхватывается автоматически — запись в `opencode.jsonc` не нужна. Если кладёшь плагин в другое место, добавь путь в массив `"plugins"` (в OpenCode V2 ключ именно `plugins`, множественное число) в `opencode.jsonc`.

### 2. Добавить guidelines в глобальный `AGENTS.md` (рекомендуется)

```powershell
# Windows PowerShell
Copy-Item .\AGENTS.md "$env:USERPROFILE\.config\opencode\AGENTS.md"
```

```bash
# macOS / Linux
cp AGENTS.md ~/.config/opencode/AGENTS.md
```

Если глобальный `AGENTS.md` уже существует — не перезаписывай его, а допиши содержимое `AGENTS.md` из репозитория в конец.

### 3. Перезапустить / перезагрузить OpenCode

```bash
opencode reload
```

или просто перезапусти TUI. Проверка:

```bash
opencode plugin list
```

В списке должен появиться `opencode-widgets`.

## Как пользоваться

Просто попроси агента:

- «Покажи схемой, как работает …» → `flow` / `sequence` / `tree`;
- «Сравни … в таблице / дашборде» → `table` / `dashboard`;
- «Спроси меня, какой вариант выбрать» → агент вызовет `ask_user`.

Плагин добавляет инструкцию в системный промпт автоматически, а `AGENTS.md` усиливает правило: агент рисует схемы по умолчанию для объяснений.

### Интерактивные формы — `ask_user`

Тул принимает `title`, необязательный `message` и массив `fields`:

```json
{
  "title": "Deploy",
  "message": "Выбери окружение и проверки",
  "fields": [
    { "key": "env", "type": "select", "title": "Окружение", "required": true, "options": [
      { "value": "staging", "label": "Staging", "description": "Безопасная песочница" },
      { "value": "prod", "label": "Production", "description": "Живые пользователи" }
    ]},
    { "key": "checks", "type": "multiselect", "title": "Проверки", "options": [
      { "value": "tests", "label": "Тесты" }, { "value": "lint", "label": "Линтер" }
    ]},
    { "key": "confirm", "type": "confirm", "title": "Продолжаем?" }
  ]
}
```

- Одно поле `select` или `confirm` отправляется сразу по выбору.
- Несколько полей — форма с вкладками, review и Submit.
- `custom: true` у `select`/`multiselect` разрешает ввести свой ответ.
- Результат приходит модели как JSON: `{"status":"answered","answers":{...}}` или `{"status":"cancelled"}`.

### Inline-виджеты — ```` ```ui ````

Агент вставляет в ответ блок с JSON-объектом; плагин рисует его карточкой в ленте. Поддерживаемые типы:

| Тип | Для чего |
| --- | --- |
| `flow` | процесс/пайплайн: шаги со стрелками (`direction: "LR"` или `"TB"`) |
| `sequence` | взаимодействие участников: линии жизни, стрелки, `kind: "return"` |
| `tree` | архитектура, иерархия, mindmap |
| `stats` / `dashboard` | KPI-плитки с `delta`, `hint`, `spark` (dashboard — сетка) |
| `line` | braille-график с несколькими сериями |
| `spark` | спарклайн + мин/макс/изменение |
| `heatmap` | матрица с цветовой интенсивностью |
| `bars` | горизонтальные бары |
| `table` | таблица (на узком экране сама перестраивается в карточки) |
| `choices` | варианты выбора с описанием и «рекомендую» |
| `steps` | шаги со статусами `done` / `active` / `todo` / `error`; `size: "lg"` — крупная полоса-заголовок у пункта |
| `callout` | цветной баннер: `info` / `success` / `warning` / `danger` |
| `badges` | цветные пилюли-теги |
| `card` | карточка: `subtitle`, `body`, `items`, `footer`; `size: "lg"` — крупный заголовок-полоса из `title` |

Примеры:

````markdown
```ui
{
  "type": "flow",
  "title": "Как работает скилл",
  "direction": "LR",
  "steps": [
    { "label": "Запрос", "detail": "«Напиши тесты»", "tone": "accent" },
    { "label": "Skills", "detail": "видит слово «тесты»", "tone": "accent2" },
    { "label": "Результат", "detail": "12 тестов", "tone": "success" }
  ]
}
```

```ui
{
  "type": "sequence",
  "title": "Запрос к MCP",
  "participants": [
    { "id": "u", "label": "Ты" },
    { "id": "a", "label": "OpenCode" },
    { "id": "m", "label": "MCP" }
  ],
  "messages": [
    { "from": "u", "to": "a", "label": "найди issue" },
    { "from": "a", "to": "m", "label": "list_issues" },
    { "from": "m", "to": "a", "label": "issues", "kind": "return" },
    { "from": "a", "to": "u", "label": "3 issue", "kind": "return" }
  ]
}
```

```ui
{
  "type": "tree",
  "title": "OpenCode",
  "root": {
    "label": "OpenCode",
    "detail": "ИИ-агент",
    "children": [
      { "label": "Тулы", "detail": "grep · read · edit" },
      { "label": "Skills", "children": [{ "label": "write-tests" }] },
      { "label": "MCP", "tone": "accent3", "children": [{ "label": "GitHub" }] }
    ]
  }
}
```

```ui
{
  "type": "dashboard",
  "title": "Неделя",
  "columns": 3,
  "items": [
    { "label": "Revenue", "value": "$48k", "delta": "+12%", "hint": "vs last week", "spark": [31, 34, 38, 44, 48] },
    { "label": "Orders", "value": "1284", "delta": "+5%", "spark": [20, 24, 22, 28, 30] }
  ]
}
```

```ui
{
  "type": "line",
  "title": "Weekly traffic",
  "unit": "k",
  "labels": ["Mon", "Tue", "Wed", "Thu", "Fri"],
  "series": [
    { "name": "This week", "data": [52, 61, 58, 74, 81] },
    { "name": "Last week", "data": [48, 53, 56, 61, 72] }
  ]
}
```

```ui
{
  "type": "heatmap",
  "title": "Activity",
  "rowLabels": ["Mon", "Tue", "Wed"],
  "colLabels": ["w1", "w2", "w3", "w4"],
  "rows": [[2, 5, 8, 6], [1, 4, 9, 7], [0, 3, 5, 4]]
}
```

```ui
{
  "type": "choices",
  "title": "Что дальше?",
  "options": [
    { "label": "Вариант A", "description": "Первый вариант", "recommended": true },
    { "label": "Вариант B", "description": "Второй вариант" }
  ]
}
```

```ui
{ "type": "callout", "tone": "success", "title": "Готово", "text": "Всё отрисовано в терминале." }
```
````

Цвета берутся из активной темы OpenCode. На узком терминале карточки пересобираются под ширину, таблицы переносят текст внутри ячеек и при совсем узком экране переключаются в вертикальные карточки, `flow` — в столбец.

### Переполнение и крупные заголовки

- **Текст больше не обрезается `…`**: таблицы считают натуральные ширины колонок, растягиваются на всю ширину виджета, переносят длинные ячейки на несколько строк, а если колонки совсем не помещаются — сворачиваются в стек карточек. `card`, `choices`, `tree`, `steps`, `tiles`, `bars`, `badges` и `sequence` (шапки участников, подписи стрелок и self-loop) тоже переносят длинный текст. Обрезка остаётся только у геометрически жёстких подписей осей графиков и `heatmap`.
- **Псевдо-крупный заголовок**: у `card` и `steps` можно указать `"size": "lg"` (или `"large": true`) — заголовок рисуется жирным текстом на цветной полосе на всю ширину с увеличенными отступами. Настоящего `fontSize` в терминале нет, поэтому это визуальная имитация крупного заголовка.

### Inline-разметка внутри виджетов

В текстовых полях виджетов (`body`, `text`, `subtitle`, `label`, `detail`, `description`, `items`, ячейки таблиц, `hint`, `footer` и т.п.) работает inline-разметка, а не сырой текст:

| Синтаксис | Как выглядит |
| --- | --- |
| `**жирный**` | жирный, цвет `markdown.strong` из темы |
| `*курсив*` | курсив, цвет `markdown.emphasis` из темы |
| `` `код` `` | inline-код, цвет `markdown.code` из темы |
| `[текст](https://example.com)` | цвет `markdown.link`, подчёркивание, **кликабельная ссылка** |
| `<u>подчёркнутый</u>` | подчёркнутый текст |
| `~~зачёркнутый~~` | зачёркнутый текст |
| `https://example.com` | голый URL сам становится кликабельной ссылкой |

Цвета берутся из `markdown.link / strong / emphasis / code` активной темы OpenCode (если их нет — мягкие fallback-цвета). Заголовок виджета в рамке (`title`) рисуется обычным текстом без разметки; строки `diff` остаются кодом и не парсятся. Ссылки рендерятся как настоящие hyperlink-чанки OpenTUI: клик по ним открывает URL (через OpenCode / терминал).

## Структура

- `index.ts` — серверная часть: тул `ask_user`, ожидание ответа формы, инъекция промпта в системный контекст.
- `tui.ts` — TUI-часть: регистрирует рендерер для языков `ui` и `widget`.
- `render.ts` — парсер JSON и отрисовка всех виджетов через OpenTUI.
- `prompt.ts` — инструкция для модели.
- `AGENTS.md` — guidelines для глобального `~/.config/opencode/AGENTS.md`.

## Решение проблем

- **Карточки старые / серые** — перезапусти OpenCode: TUI мог не подхватить обновлённый `render.ts` через hot reload.
- **Плагин не появился** — проверь `opencode plugin list`; папка должна лежать в `~/.config/opencode/plugins/opencode-widgets` (или путь должен быть в массиве `"plugins"` в `opencode.jsonc`).
- **Ошибка `Plugin failed: ...`** — в `opencode.jsonc` не должно быть старого ключа `"plugin"` (V1); в OpenCode V2 используется `"plugins"`.
- **Форма `ask_user` не открылась** — она показывается только в интерактивном TUI; в headless `opencode run` форма будет отменена.

## Лицензия

MIT — см. [LICENSE](LICENSE).
