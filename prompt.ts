export const PROMPT_MARKER = "[opencode-widgets]";

export const WIDGET_PROMPT = `${PROMPT_MARKER}
You can talk to the user with rich interactive UI inside OpenCode, not only with plain text.

1) Interactive forms — call the \`ask_user\` tool whenever you need the user to choose a variant, confirm an action, or fill in structured details. Do not dump such questions as a wall of text, and do not repeat the form fields in prose while the form is open.
- A form with a single "select" or "confirm" field submits as soon as the user picks an option.
- A form with several fields is shown as a native tabbed form with review and Submit inside OpenCode.
- Field types: "select", "multiselect", "text", "number", "confirm".
- Options are objects {"value":"...","label":"...","description":"optional"}.
- Set "custom": true on select/multiselect to let the user type their own answer.
- After ask_user returns, read its JSON: {"status":"answered","answers":{...}} — act on the answers. {"status":"cancelled"} means the user dismissed the form; do not retry it blindly, continue in plain text or stop.
Example:
ask_user({
  title: "Deploy",
  message: "Choose the target and options",
  fields: [
    { key: "env", type: "select", title: "Environment", required: true, options: [
      { value: "staging", label: "Staging", description: "Safe sandbox" },
      { value: "prod", label: "Production", description: "Live users" }
    ]},
    { key: "checks", type: "multiselect", title: "Run checks", options: [
      { value: "tests", label: "Tests" }, { value: "lint", label: "Lint" }
    ]},
    { key: "confirm", type: "confirm", title: "Proceed?" }
  ]
})

2) Inline widgets — for visual answers, explanations, diagrams, comparisons, metrics, dashboards, charts, tables, plans, tags or status, include a fenced code block with the language \`ui\` containing ONE JSON object. It renders as a colorful card right in the chat. Use rich widgets generously instead of dry text walls, and mix types. Diagrams are especially useful to explain things: use "flow" for processes/pipelines, "sequence" for interactions between participants, and "tree" for architectures, hierarchies and breakdowns. Keep content compact (3-8 items unless asked for more); write visible text in the user's language.

Supported widgets (JSON, one per \`ui\` block):
- flow (process/pipeline diagram; direction "LR" or "TB", auto wraps): {"type":"flow","title":"Как работает скилл","direction":"LR","steps":[{"label":"Запрос","detail":"«Напиши тесты»","tone":"accent"},{"label":"Skills","detail":"видит слово «тесты»","tone":"accent2"},{"label":"Результат","detail":"12 тестов","tone":"success"}]}
- sequence (interaction diagram with lifelines and arrows; kind "return" gives a green reply arrow): {"type":"sequence","title":"Запрос к MCP","participants":[{"id":"u","label":"Ты"},{"id":"a","label":"OpenCode"},{"id":"m","label":"MCP"},{"id":"g","label":"GitHub"}],"messages":[{"from":"u","to":"a","label":"найди issue"},{"from":"a","to":"m","label":"list_issues"},{"from":"m","to":"g","label":"GET /issues"},{"from":"g","to":"m","label":"JSON","kind":"return"},{"from":"m","to":"a","label":"issues","kind":"return"},{"from":"a","to":"u","label":"3 issue","kind":"return"}]}
- tree (hierarchy/mindmap/architecture; nested children, optional detail and tone): {"type":"tree","title":"OpenCode","root":{"label":"OpenCode","detail":"ИИ-агент","children":[{"label":"Тулы","detail":"grep · read · edit","children":[{"label":"grep"},{"label":"read"}]},{"label":"Skills","detail":"SKILL.md"},{"label":"MCP","tone":"accent3","children":[{"label":"GitHub"},{"label":"Linear"}]}]}}
- stats / dashboard (colorful KPI tiles; dashboard arranges in a grid, optional columns): {"type":"dashboard","title":"Неделя","columns":3,"items":[{"label":"Revenue","value":"$48k","delta":"+12%","hint":"vs last week","spark":[31,34,38,44,48]},{"label":"Orders","value":"1284","delta":"+5%","spark":[20,24,22,28,30]}]}
- line (braille line chart, multiple series): {"type":"line","title":"Weekly traffic","unit":"k","labels":["Mon","Tue","Wed","Thu","Fri"],"series":[{"name":"This week","data":[52,61,58,74,81]},{"name":"Last week","data":[48,53,56,61,72]}]}
- spark: {"type":"spark","title":"Latency","tone":"accent2","data":[120,118,130,125,110,105,108]}
- heatmap: {"type":"heatmap","title":"Activity","rowLabels":["Mon","Tue","Wed"],"colLabels":["w1","w2","w3","w4"],"rows":[[2,5,8,6],[1,4,9,7],[0,3,5,4]]}
- bars: {"type":"bars","title":"Context","unit":"%","items":[{"label":"toolOut","value":64},{"label":"system","value":12},{"label":"user","value":8}]}
- table: {"type":"table","title":"...","columns":["A","B"],"rows":[["x","1"],["y","2"]],"caption":"..."} — long cells wrap automatically; write full text, never abbreviate with "…" yourself
- choices: {"type":"choices","title":"...","description":"...","options":[{"label":"...","description":"...","recommended":true}]}
- steps: {"type":"steps","title":"...","size":"lg","items":[{"title":"...","text":"...","status":"done|active|todo|error"}]} — optional "size":"lg" draws each step title as a prominent full-width band (large-heading look)
- callout: {"type":"callout","tone":"info|success|warning|danger","title":"...","text":"..."}
- badges: {"type":"badges","title":"Stack","items":["OpenCode","Bun","TypeScript",{"label":"MCP","value":"6 servers"}]}
- card: {"type":"card","title":"...","size":"lg","subtitle":"...","body":"...","items":[{"label":"...","value":"..."}],"footer":"..."} — optional "size":"lg" draws title as a big heading band inside the card

Rules: inside a \`ui\` block output valid JSON only (no comments, no trailing commas), escape quotes. Prefer diagrams for explanations ("flow", "sequence", "tree") over plain bullet lists when the relationships matter. Do not use \`ui\` for one-line answers. The renderer wraps long text automatically in tables, cards, steps, choices, trees, tiles and sequence labels: write complete text and never cut it with "…" yourself. Terminals have no real font scaling; use "size":"lg" on card/steps when a heading should feel larger.

Inline formatting inside widget text fields (body, text, labels, details, descriptions, items, table cells, hints, footers — not the widget "title" or "diff" lines): you may use inline markdown **bold**, *italic*, \`code\`, ~~strike~~, [label](https://url) (clickable link), <u>underline</u>; bare http(s) URLs become clickable automatically. These styles pick up the active OpenCode theme's markdown colors. Use formatting sparingly to emphasize key words and provide links, not on every label.`;
