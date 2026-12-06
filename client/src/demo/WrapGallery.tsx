import { useEffect, useId, useState } from "react";
import { Check, ChevronDown, LockKeyhole, Palette } from "lucide-react";
import { skins, wrapCategories } from "./cards";
import { locked, type DemoProps, type DemoState } from "./model";
import { CarArtwork } from "./UnifiedCard";
import {
  canApplyTheme,
  commerceLocked,
  hasDigitalRight,
  isPaidTheme,
} from "./commerce";
import { DigitalThemePanel, OfflineThemePanel } from "./WrapShop";
import "./cards.css";
import "./wrap-gallery.css";

export type WrapGalleryProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify"
> & {
  onShop?: (themeId: string) => void;
};
type WrapCategory = (typeof wrapCategories)[number];

/** The only shared-state mutation from this gallery is an explicit skin patch. */
export function createSkinApplication(state: DemoState, skin: string) {
  if (
    locked(state, "phone") ||
    skin === state.skin ||
    !canApplyTheme(state, skin)
  )
    return null;
  return { type: "patch" as const, data: { skin } };
}

export default function WrapGallery({
  state,
  dispatch,
  notify,
  onShop,
}: WrapGalleryProps) {
  const id = useId();
  const [draft, setDraft] = useState(state.skin);
  const [inlineShop, setInlineShop] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<WrapCategory>>(
    () => new Set(wrapCategories.slice(0, 2))
  );
  const disabled = locked(state, "phone") || commerceLocked(state);
  const preview = skins.find(theme => theme.id === draft);
  const applied = skins.find(theme => theme.id === state.skin);
  const isApplied = draft === state.skin;
  const needsPurchase =
    isPaidTheme(draft) && !hasDigitalRight(state, draft, "wrap");

  // Another screen may apply a wrap; it replaces an uncommitted local preview.
  useEffect(() => setDraft(state.skin), [state.skin]);

  const toggleCategory = (category: WrapCategory) => {
    setExpanded(previous => {
      const next = new Set(previous);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };
  const apply = () => {
    const action = createSkinApplication(state, draft);
    if (!action) return;
    dispatch(action);
    notify("已应用这款车衣，手机合卡与中控同步；昵称、装备和公开权限未改变。");
  };

  return (
    <section className="wrap-gallery" aria-labelledby={`${id}-title`}>
      <header className="wrap-gallery-heading">
        <div>
          <span className="wrap-gallery-eyebrow">WRAP ATELIER</span>
          <h3 id={`${id}-title`}>
            <Palette size={16} aria-hidden="true" /> 车衣图库
          </h3>
          <p>{skins.length} 款主题 · 点击先预览，喜欢再应用</p>
        </div>
        <span className="wrap-gallery-count">
          {wrapCategories.length} 类灵感
        </span>
      </header>

      <div
        className="wrap-gallery-current"
        aria-label="当前应用的车衣"
        aria-live="polite"
      >
        <Check size={14} aria-hidden="true" />
        <span>当前应用</span>
        <b>{applied?.label || state.skin}</b>
      </div>

      <section
        className="wrap-gallery-preview"
        aria-labelledby={`${id}-preview`}
      >
        <div className="wrap-gallery-preview-heading">
          <h4 id={`${id}-preview`}>车衣效果预览</h4>
          <span>{isApplied ? "与当前应用一致" : "仅预览 · 尚未应用"}</span>
        </div>
        <div className="wrap-gallery-preview-art">
          <CarArtwork skin={draft} />
        </div>
        <div
          className="wrap-gallery-preview-copy"
          aria-live="polite"
          aria-atomic="true"
        >
          <b>{preview?.label || draft}</b>
          <p>{preview?.description || "选择下方主题查看配色与车身效果。"}</p>
        </div>
        <button
          type="button"
          className="wrap-gallery-apply"
          disabled={disabled || isApplied || !preview || needsPurchase}
          onClick={apply}
        >
          {isApplied && <Check size={14} aria-hidden="true" />}
          应用这款车衣
        </button>
        {isPaidTheme(draft) ? (
          <>
            <p className="wrap-gallery-commerce-note">
              {needsPurchase
                ? "免费试穿不收费；应用此款须先获得数字车衣演练权益。"
                : "已有本次车衣权益；应用仍需明确点击。"}{" "}
              定价与商业授权待核实，不真实付款。
            </p>
            <button
              type="button"
              className="wrap-gallery-shop"
              disabled={disabled}
              onClick={() => {
                if (commerceLocked(state)) return;
                if (onShop) onShop(draft);
                else
                  setInlineShop(previous =>
                    previous === draft ? null : draft
                  );
              }}
            >
              {onShop
                ? "查看数字商品与同款线下方案"
                : inlineShop === draft
                  ? "收起商品与线下方案"
                  : "展开数字商品与同款线下方案"}
            </button>
          </>
        ) : (
          <p className="wrap-gallery-commerce-note">
            {["海岸线", "落日信号", "青草地"].includes(draft)
              ? "免费基础主题，继续直接体验。"
              : "免费概念体验；角色／素材商业授权未经核实，不售卖、不承接线下制作。"}
          </p>
        )}
        <p className="wrap-gallery-note">
          只更新本次车衣，不改昵称、车名、装备或公开权限；数字车贴保持原样。
        </p>
      </section>

      {!onShop && inlineShop === draft && isPaidTheme(draft) && (
        <div className="wrap-gallery-inline-shop" aria-label="图库内商品接续">
          <DigitalThemePanel
            key={draft}
            state={state}
            dispatch={dispatch}
            notify={notify}
            themeId={draft}
            previewed
          />
          <OfflineThemePanel
            key={`offline-${draft}`}
            state={state}
            dispatch={dispatch}
            notify={notify}
            themeId={draft}
          />
        </div>
      )}

      {disabled && (
        <p className="wrap-gallery-warning" role="status">
          <LockKeyhole size={15} aria-hidden="true" />
          请安全驻车并主动恢复后，再选择或应用车衣。
        </p>
      )}

      <div
        className="wrap-gallery-browse-controls"
        aria-label="车衣分类展开控制"
      >
        <span>分类可同时展开</span>
        <div>
          <button
            type="button"
            onClick={() => setExpanded(new Set(wrapCategories))}
          >
            全部展开
          </button>
          <button type="button" onClick={() => setExpanded(new Set())}>
            全部收起
          </button>
        </div>
      </div>

      <div className="wrap-gallery-categories">
        {wrapCategories.map((category, index) => {
          const themes = skins.filter(theme => theme.category === category);
          const open = expanded.has(category);
          const groupId = `${id}-group-${index}`;
          const headingId = `${id}-category-${index}`;
          return (
            <section className="wrap-gallery-category" key={category}>
              <h4>
                <button
                  id={headingId}
                  type="button"
                  className="wrap-gallery-category-toggle"
                  aria-expanded={open}
                  aria-controls={groupId}
                  onClick={() => toggleCategory(category)}
                >
                  <span>{category}</span>
                  <small>{themes.length} 款</small>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
              </h4>
              <div
                id={groupId}
                className="wrap-gallery-grid"
                role="group"
                aria-labelledby={headingId}
                hidden={!open}
              >
                {themes.map(theme => {
                  const selected = draft === theme.id;
                  const current = state.skin === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      data-wrap-theme={theme.id}
                      className={`wrap-gallery-theme ${selected ? "wrap-gallery-theme-selected" : ""}`}
                      aria-label={`预览${theme.label}车衣${current ? "，当前应用" : ""}`}
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => {
                        if (!locked(state, "phone") && !commerceLocked(state))
                          setDraft(theme.id);
                      }}
                    >
                      <CarArtwork skin={theme.id} compact />
                      <span className="wrap-gallery-theme-copy">
                        <b>{theme.label}</b>
                        <span className="wrap-gallery-description">
                          {theme.description}
                        </span>
                        <span className="wrap-gallery-theme-status">
                          <span className="wrap-gallery-rights-badge">
                            {isPaidTheme(theme.id)
                              ? hasDigitalRight(state, theme.id, "wrap")
                                ? "已有演练车衣权益"
                                : "免费试穿 · 权益另购"
                              : ["海岸线", "落日信号", "青草地"].includes(
                                    theme.id
                                  )
                                ? "免费基础"
                                : "概念体验 · 不售卖"}
                          </span>
                          {current && (
                            <span className="wrap-gallery-applied-badge">
                              <Check size={11} aria-hidden="true" /> 当前应用
                            </span>
                          )}
                          {selected && (
                            <span className="wrap-gallery-draft-badge">
                              预览中
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <p className="wrap-gallery-note">
        展开、收起和预览只是浏览，不会自动保存或公开。
      </p>
    </section>
  );
}
