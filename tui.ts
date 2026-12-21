import { Plugin } from "@opencode/plugin/tui";
import { BoxRenderable, RGBA, StyledText, TextAttributes, TextRenderable } from "@opentui/core";
import { createWidgetBlockRenderer, paletteFromTheme } from "./render";

const DEFAULT_LANGUAGES = ["ui", "widget"];

export default Plugin.define({
  id: "opencode-widgets",
  setup(context) {
    const options = (context.options ?? {}) as {
      languages?: string[];
      maxWidth?: number;
      toast?: boolean;
    };

    const theme = () => paletteFromTheme(context.theme, context.themeMode);
    const tui = { BoxRenderable, TextRenderable, StyledText, RGBA, TextAttributes };
    const render = createWidgetBlockRenderer(tui, context.renderer, {
      theme,
      maxWidth: typeof options.maxWidth === "number" ? options.maxWidth : undefined,
    });

    const languages =
      Array.isArray(options.languages) && options.languages.length > 0
        ? options.languages
        : DEFAULT_LANGUAGES;

    const offs: Array<() => void> = [];
    for (const lang of languages) {
      try {
        offs.push(context.markdown.registerCodeBlockRenderer(lang, render));
      } catch {
        // language already owned by another plugin
      }
    }

    if (options.toast) {
      try {
        context.ui.toast.show({
          message: `widgets: ${languages.map((l) => "```" + l).join(", ")} blocks render inline; ask_user form tool is ready`,
          variant: "success",
          duration: 3500,
        });
      } catch {}
    }

    return () => {
      for (const off of offs.splice(0)) off();
    };
  },
});
