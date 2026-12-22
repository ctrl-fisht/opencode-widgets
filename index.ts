import { PROMPT_MARKER, WIDGET_PROMPT } from "./prompt";

const opencodeWidgets = {
  id: "opencode-widgets",
  async setup(ctx: any) {
    const cleanups: Array<() => void> = [];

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
