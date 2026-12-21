import { PROMPT_MARKER, WIDGET_PROMPT } from "./prompt";

const TOOL_NAME = "ask_user";
const POLL_MS = 150;
const TIMEOUT_MS = 15 * 60 * 1000;

const ASK_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", description: "Short form title shown at the top" },
    message: { type: "string", description: "Optional context text shown under the title" },
    fields: {
      type: "array",
      minItems: 1,
      maxItems: 10,
      description: "Fields of the form. One field -> a single question; several fields -> tabbed form with review and Submit.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          key: { type: "string", description: "Stable answer key (latin, snake_case)" },
          type: {
            type: "string",
            enum: ["select", "multiselect", "text", "number", "confirm"],
          },
          title: { type: "string", description: "Field label" },
          description: { type: "string", description: "Optional hint shown under the field" },
          placeholder: { type: "string", description: "Placeholder for text/number inputs" },
          required: { type: "boolean", description: "Default true" },
          custom: { type: "boolean", description: "Allow typing a custom answer for select/multiselect" },
          min: { type: "number", description: "Minimum for number fields" },
          max: { type: "number", description: "Maximum for number fields" },
          default: {},
          options: {
            type: "array",
            description: "Options for select/multiselect",
            items: {
              anyOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    value: { type: "string" },
                    label: { type: "string" },
                    description: { type: "string" },
                  },
                  required: ["value", "label"],
                },
              ],
            },
          },
        },
        required: ["key", "type", "title"],
      },
    },
  },
  required: ["title", "fields"],
};

type RawOption = string | { value?: unknown; label?: unknown; description?: unknown };

type RawField = {
  key?: unknown;
  type?: unknown;
  title?: unknown;
  label?: unknown;
  description?: unknown;
  placeholder?: unknown;
  required?: unknown;
  custom?: unknown;
  min?: unknown;
  max?: unknown;
  default?: unknown;
  options?: unknown;
};

function toOptions(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ value: string; label: string; description?: string }> = [];
  const seen = new Set<string>();
  for (const item of raw as RawOption[]) {
    let value = "";
    let label = "";
    let description: string | undefined;
    if (typeof item === "string") {
      value = item;
      label = item;
    } else if (item && typeof item === "object") {
      value = String(item.value ?? item.label ?? "").trim();
      label = String(item.label ?? item.value ?? "").trim();
      if (item.description !== undefined && item.description !== null && String(item.description).trim()) {
        description = String(item.description);
      }
    }
    if (!value && !label) continue;
    if (!value) value = label;
    if (!label) label = value;
    if (seen.has(value)) continue;
    seen.add(value);
    out.push(description ? { value, label, description } : { value, label });
  }
  return out;
}

function normalizeAskInput(input: any) {
  const title =
    typeof input?.title === "string" && input.title.trim() ? input.title.trim() : "Вопрос";
  const message =
    typeof input?.message === "string" && input.message.trim() ? input.message.trim() : undefined;
  const rawFields: RawField[] = Array.isArray(input?.fields) ? input.fields : [];
  const fields: any[] = [];
  const usedKeys = new Set<string>();

  rawFields.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    let rawType = String(raw.type ?? "text").toLowerCase();
    if (rawType === "choice" || rawType === "radio" || rawType === "string_select") rawType = "select";
    if (rawType === "multi-select" || rawType === "multi" || rawType === "checkboxes") rawType = "multiselect";
    if (rawType === "boolean" || rawType === "yesno" || rawType === "yes_no" || rawType === "bool") rawType = "confirm";
    if (rawType === "string" || rawType === "input") rawType = "text";
    if (rawType === "integer" || rawType === "int") rawType = "number";
    const type = ["select", "multiselect", "text", "number", "confirm"].includes(rawType) ? rawType : "text";

    let key = typeof raw.key === "string" && raw.key.trim() ? raw.key.trim() : `field_${index + 1}`;
    let suffix = 2;
    const baseKey = key;
    while (usedKeys.has(key)) key = `${baseKey}_${suffix++}`;
    usedKeys.add(key);

    const rawTitle = typeof raw.title === "string" ? raw.title.trim() : "";
    const rawLabel = typeof raw.label === "string" ? raw.label.trim() : "";
    const fieldTitle = rawTitle || rawLabel || key;
    const description =
      typeof raw.description === "string" && raw.description.trim() ? raw.description.trim() : undefined;

    const base: any = {
      key,
      title: fieldTitle,
      ...(description ? { description } : {}),
      required: raw.required !== false,
    };

    if (type === "select") {
      const options = toOptions(raw.options);
      if (options.length > 0) {
        const field: any = { ...base, type: "string", options };
        if (raw.custom === true) field.custom = true;
        if (typeof raw.default === "string" && options.some((o) => o.value === raw.default)) {
          field.default = raw.default;
        }
        fields.push(field);
      } else {
        const field: any = { ...base, type: "string" };
        if (typeof raw.placeholder === "string" && raw.placeholder) field.placeholder = raw.placeholder;
        if (typeof raw.default === "string") field.default = raw.default;
        fields.push(field);
      }
      return;
    }

    if (type === "multiselect") {
      const options = toOptions(raw.options);
      if (options.length === 0) return;
      const field: any = { ...base, type: "multiselect", options };
      if (raw.custom === true) field.custom = true;
      if (Array.isArray(raw.default)) {
        const def = raw.default.filter((v): v is string => typeof v === "string" && options.some((o) => o.value === v));
        if (def.length > 0) field.default = def;
      }
      fields.push(field);
      return;
    }

    if (type === "number") {
      const field: any = { ...base, type: "number" };
      if (typeof raw.min === "number" && Number.isFinite(raw.min)) field.minimum = raw.min;
      if (typeof raw.max === "number" && Number.isFinite(raw.max)) field.maximum = raw.max;
      if (typeof raw.default === "number" && Number.isFinite(raw.default)) field.default = raw.default;
      fields.push(field);
      return;
    }

    if (type === "confirm") {
      const field: any = { ...base, type: "boolean" };
      if (typeof raw.default === "boolean") field.default = raw.default;
      fields.push(field);
      return;
    }

    const field: any = { ...base, type: "string" };
    if (typeof raw.placeholder === "string" && raw.placeholder) field.placeholder = raw.placeholder;
    if (typeof raw.default === "string") field.default = raw.default;
    fields.push(field);
  });

  return { title, message, fields };
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

const opencodeWidgets = {
  id: "opencode-widgets",
  async setup(ctx: any) {
    const cleanups: Array<() => void> = [];

    try {
      const registration = await ctx.tool.transform((editor: any) => {
        editor.add({
          name: TOOL_NAME,
          description:
            "Ask the user interactively inside OpenCode: opens a native terminal form (select, multiselect, text, number, confirm) and returns the answers as JSON. Prefer this over asking questions in prose. A single select/confirm field submits on pick; multi-field forms are shown as tabs with review + Submit. Returns {\"status\":\"answered\",\"answers\":{...}} or {\"status\":\"cancelled\"}.",
          input: ASK_INPUT_SCHEMA,
          execute: async (input: any, context: any) => {
            const sessionID: string = context.sessionID;
            const signal: AbortSignal | undefined = context.signal;
            const payload = normalizeAskInput(input);
            if (payload.fields.length === 0) {
              return {
                content: "ask_user error: no valid fields were provided. Provide at least one field with type select, multiselect, text, number or confirm.",
              };
            }

            let form: any;
            try {
              form = await ctx.session.form.create({
                sessionID,
                title: payload.title,
                ...(payload.message ? { metadata: { message: payload.message } } : {}),
                fields: payload.fields,
              });
            } catch (error) {
              return {
                content: `ask_user error: could not open the form: ${error instanceof Error ? error.message : String(error)}`,
              };
            }

            let settled = false;
            const cancelForm = () => {
              if (settled) return;
              settled = true;
              return ctx.session.form
                .cancel({ sessionID, formID: form.id, message: "Cancelled by the agent" })
                .catch(() => {});
            };
            const onAbort = () => {
              void cancelForm();
            };
            signal?.addEventListener("abort", onAbort, { once: true });

            const startedAt = Date.now();
            try {
              while (true) {
                if (signal?.aborted) {
                  await cancelForm();
                  return { content: JSON.stringify({ status: "aborted" }) };
                }
                if (Date.now() - startedAt > TIMEOUT_MS) {
                  await cancelForm();
                  return {
                    content: JSON.stringify({
                      status: "timeout",
                      message: "The user did not answer the form in time.",
                    }),
                  };
                }

                let detail: any;
                try {
                  detail = await ctx.session.form.get({ sessionID, formID: form.id });
                } catch (error) {
                  return {
                    content: `ask_user error: could not read the form state: ${error instanceof Error ? error.message : String(error)}`,
                  };
                }

                const state = detail?.state;
                if (state?.status === "answered") {
                  settled = true;
                  return {
                    content: JSON.stringify({ status: "answered", answers: state.answer ?? {} }),
                  };
                }
                if (state?.status === "cancelled") {
                  settled = true;
                  return {
                    content: JSON.stringify({
                      status: "cancelled",
                      ...(state.message ? { message: state.message } : {}),
                    }),
                  };
                }

                await sleep(POLL_MS);
              }
            } finally {
              signal?.removeEventListener("abort", onAbort);
            }
          },
        });
      });
      cleanups.push(() => {
        try {
          void registration?.dispose?.();
        } catch {}
      });
    } catch (error) {
      console.error("[opencode-widgets] failed to register ask_user:", error);
    }

    try {
      const hook = await ctx.session.hook("context", (input: any) => {
        const system = input?.system;
        if (!Array.isArray(system)) return;
        if (
          system.some(
            (part: any) =>
              part && part.type === "text" && typeof part.text === "string" && part.text.includes(PROMPT_MARKER),
          )
        ) {
          return;
        }
        system.push({ type: "text", text: WIDGET_PROMPT });
      });
      cleanups.push(() => {
        try {
          void hook?.dispose?.();
        } catch {}
      });
    } catch (error) {
      console.error("[opencode-widgets] failed to register prompt hook:", error);
    }

    return () => {
      for (const cleanup of cleanups.splice(0)) cleanup();
    };
  },
};

export default opencodeWidgets;
