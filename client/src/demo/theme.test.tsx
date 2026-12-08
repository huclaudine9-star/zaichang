import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as themeContext from "../contexts/ThemeContext";
import ThemeToggle from "./ThemeToggle";
import Phone from "./Phone";
import { initialState } from "./model";

const callbacks = { dispatch: () => {}, notify: () => {}, setPhonePage: () => {} };
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockDocument() {
  const classList = { toggle: vi.fn() };
  const root = { classList, dataset: {} as Record<string, string>, style: { colorScheme: "" } };
  const meta = { setAttribute: vi.fn() };
  return { document: { documentElement: root, querySelector: () => meta }, root, meta };
}

describe("手机浅色／深色外观", () => {
  it("无浏览器与无有效偏好默认浅色，非法值不进入主题状态", () => {
    expect(themeContext.readStoredTheme()).toBe("light");
    for (const value of [null, "", "system", "unexpected"]) {
      vi.stubGlobal("window", { localStorage: { getItem: () => value } });
      expect(themeContext.readStoredTheme()).toBe("light");
    }
    vi.stubGlobal("window", { localStorage: { getItem: () => "dark" } });
    expect(themeContext.readStoredTheme()).toBe("dark");
    vi.stubGlobal("window", { localStorage: { getItem: () => "light" } });
    expect(themeContext.readStoredTheme("dark")).toBe("light");
  });
  it("刷新读取选择，存储被阻止仍可应用主题且不抛错", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    } });
    themeContext.persistTheme("dark");
    expect(themeContext.readStoredTheme()).toBe("dark");
    themeContext.persistTheme("light");
    expect(themeContext.readStoredTheme()).toBe("light");
    vi.stubGlobal("window", { get localStorage() { throw new Error("Storage blocked"); } });
    expect(themeContext.readStoredTheme()).toBe("light");
    expect(() => themeContext.persistTheme("dark")).not.toThrow();
    const { document, root } = mockDocument();
    vi.stubGlobal("document", document);
    themeContext.applyTheme("dark");
    expect(root.dataset.theme).toBe("dark");
  });
  it("根类、原生表单颜色与浏览器主题色同步双向变化", () => {
    const { document, root, meta } = mockDocument();
    vi.stubGlobal("document", document);
    for (const theme of ["dark", "light"] as const) {
      themeContext.applyTheme(theme);
      expect(root.classList.toggle).toHaveBeenLastCalledWith("dark", theme === "dark");
      expect(root.dataset.theme).toBe(theme);
      expect(root.style.colorScheme).toBe(theme);
      expect(meta.setAttribute).toHaveBeenLastCalledWith("content", themeContext.browserThemeColors[theme]);
    }
  });
  it("真实按钮执行提供者切换回调，有明确标签与当前模式", () => {
    let theme: themeContext.Theme = "light";
    const toggleTheme = vi.fn(() => { theme = theme === "light" ? "dark" : "light"; });
    vi.spyOn(themeContext, "useOptionalTheme").mockImplementation(() => ({ theme, switchable: true, toggleTheme }));
    const light = ThemeToggle({ variant: "phone" })!;
    expect(light.props["aria-label"]).toBe("切换至深色模式");
    expect(light.props["aria-pressed"]).toBe(false);
    light.props.onClick();
    const dark = ThemeToggle({ variant: "phone" })!;
    expect(dark.props["aria-label"]).toBe("切换至浅色模式");
    expect(dark.props["aria-pressed"]).toBe(true);
    expect(renderToStaticMarkup(dark)).toContain("当前：深色");
    dark.props.onClick();
    expect(theme).toBe("light");
    expect(toggleTheme).toHaveBeenCalledTimes(2);
    const disabled = ThemeToggle({ disabled: true })!;
    disabled.props.onClick();
    expect(disabled.props.disabled).toBe(true);
    expect(toggleTheme).toHaveBeenCalledTimes(2);
  });
  it("各手机业务页顶部均可切换，驾驶和待恢复时不开放设置", () => {
    const state = initialState();
    const snapshot = JSON.stringify(state);
    for (const page of ["nearby", "together", "culture", "shop", "gratitude", "credits", "cards"] as const) {
      const html = renderToStaticMarkup(
        <themeContext.ThemeProvider switchable>
          <Phone state={state} phonePage={page} {...callbacks} />
        </themeContext.ThemeProvider>
      );
      expect(html).toContain('aria-label="手机外观设置"');
      expect(html).toContain('aria-label="切换至深色模式"');
      expect(html.indexOf("phone-appearance-bar")).toBeLessThan(html.indexOf("phone-scroll"));
    }
    for (const vehicle of ["driving", "parked"] as const) {
      const html = renderToStaticMarkup(
        <themeContext.ThemeProvider switchable>
          <Phone state={{ ...state, vehicle, bound: true, resumeNeeded: true }} phonePage="nearby" {...callbacks} />
        </themeContext.ThemeProvider>
      );
      expect(html).not.toContain("手机外观设置");
      expect(html).not.toContain("切换至深色模式");
      expect(html).toContain("phone-lock");
    }
    expect(JSON.stringify(state)).toBe(snapshot);
  });
  it("首屏脚本与React一致，暗色刷新无需先显示浅色，拒绝非法偏好", () => {
    const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeDefined();
    expect(html.indexOf(script!)).toBeLessThan(html.indexOf('<div id="root">'));
    for (const stored of ["dark", "light", "invalid", null]) {
      const { document, root, meta } = mockDocument();
      vm.runInNewContext(script!, { document, localStorage: { getItem: () => stored } });
      const expected = stored === "dark" ? "dark" : "light";
      expect(root.dataset.theme).toBe(expected);
      expect(root.style.colorScheme).toBe(expected);
      expect(meta.setAttribute).toHaveBeenLastCalledWith("content", themeContext.browserThemeColors[expected]);
    }
    const { document, root } = mockDocument();
    vm.runInNewContext(script!, { document, localStorage: { getItem() { throw new Error("blocked"); } } });
    expect(root.dataset.theme).toBe("light");
  });
});
