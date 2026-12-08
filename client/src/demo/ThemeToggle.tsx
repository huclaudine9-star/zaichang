import { Moon, Sun } from "lucide-react";
import { useOptionalTheme } from "../contexts/ThemeContext";

export type ThemeToggleProps = {
  variant?: "phone" | "toolbar";
  disabled?: boolean;
};

/** Appearance is global UI state, independent of the Demo's business reducer. */
export default function ThemeToggle({
  variant = "toolbar",
  disabled = false,
}: ThemeToggleProps) {
  const controls = useOptionalTheme();
  if (!controls?.switchable || !controls.toggleTheme) return null;
  const dark = controls.theme === "dark";
  const Icon = dark ? Sun : Moon;
  const nextLabel = dark ? "浅色模式" : "深色模式";
  return (
    <button
      type="button"
      className={`theme-toggle theme-toggle--${variant}`}
      aria-label={`切换至${nextLabel}`}
      aria-pressed={dark}
      title={disabled ? "安全驻车并主动恢复后再调整外观" : `切换至${nextLabel}`}
      disabled={disabled}
      onClick={() => {
        if (!disabled) controls.toggleTheme?.();
      }}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      <span className="theme-toggle-label">{nextLabel}</span>
      {variant === "phone" && (
        <span className="theme-toggle-state">当前：{dark ? "深色" : "浅色"}</span>
      )}
    </button>
  );
}
