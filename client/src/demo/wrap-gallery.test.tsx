import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import WrapGallery, { createSkinApplication } from "./WrapGallery";
import { CardEditor } from "./CardStudio";
import CultureExplore from "./CultureExplore";
import { skins, wrapCategories } from "./cards";
import { initialState, reducer, type DemoState } from "./model";
import { commerceCatalog, isPaidTheme } from "./commerce";

const callbacks = {
  dispatch: vi.fn(),
  notify: vi.fn(),
  setPhonePage: vi.fn(),
  onView: vi.fn(),
};
const renderGallery = (state = initialState()) =>
  renderToStaticMarkup(<WrapGallery state={state} {...callbacks} />);
const themeButtons = (html: string) =>
  html.match(/<button\b[^>]*data-wrap-theme="[^"]*"[^>]*>/g) ?? [];

describe("多分类车衣图库", () => {
  it("SSR默认同时展开前两类，提供全部展开和全部收起，不提交共享状态", () => {
    callbacks.dispatch.mockClear();
    callbacks.notify.mockClear();
    const html = renderGallery();
    expect(html).toContain("车衣图库");
    expect(html).toContain("全部展开");
    expect(html).toContain("全部收起");
    expect(html).toContain("分类可同时展开");
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(2);
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(3);
    for (const category of wrapCategories.slice(0, 2))
      expect(html).toMatch(
        new RegExp(`aria-expanded="true"[^>]*><span>${category}</span>`)
      );
    expect(html.match(/class="wrap-gallery-grid"[^>]*hidden=""/g)).toHaveLength(
      3
    );
    expect(html).toContain('aria-label="当前应用的车衣"');
    expect(html).toContain("车衣效果预览");
    expect(callbacks.dispatch).not.toHaveBeenCalled();
    expect(callbacks.notify).not.toHaveBeenCalled();
  });

  it("13款主题在五类中完整且唯一，图卡包含主题、配色描述和当前标识", () => {
    const html = renderGallery();
    expect(skins).toHaveLength(13);
    expect(wrapCategories).toEqual([
      "萌趣角色",
      "动漫彩绘",
      "赛道机能",
      "生活图案",
      "游戏像素",
    ]);
    expect(new Set(skins.map(theme => theme.id)).size).toBe(13);
    expect(themeButtons(html)).toHaveLength(13);
    for (const theme of skins) {
      expect(wrapCategories).toContain(theme.category);
      expect(html).toContain(`data-wrap-theme="${theme.id}"`);
      expect(html).toContain(theme.label);
      expect(html).toContain(theme.description);
    }
    for (const category of wrapCategories)
      expect(skins.some(theme => theme.category === category)).toBe(true);
    expect(html).toContain("当前应用");
    expect(html).toContain("预览中");
    expect(html).toContain("点击先预览，喜欢再应用");
  });

  it("明确应用只生成skin patch，保留昵称、alias、装备、报名与全部权限", () => {
    const state: DemoState = {
      ...initialState(),
      nickname: "PRIVATE_OWNER",
      carAlias: "MY_ALIAS",
      equipment: ["急救药箱", "充气泵"],
      registrations: ["music"],
      profileVisibility: "仅自己",
      carVisibility: "本次活动成员",
      discoverable: true,
      myCarConfirmed: true,
      locationPublic: true,
      presencePublic: true,
      stickerPublic: true,
      chatOptIn: true,
      toolsOptIn: true,
      resourceOptIn: true,
    };
    const before = structuredClone(state);
    for (const theme of skins.filter(theme => theme.id !== state.skin)) {
      const product = commerceCatalog.find(
        item => item.themeId === theme.id && item.kind === "wrap"
      );
      const entitled = product
        ? reducer(state, {
            type: "commerce-purchase",
            productId: product.id,
            priceCents: product.priceCents,
            consent: true,
          })
        : state;
      if (isPaidTheme(theme.id))
        expect(createSkinApplication(state, theme.id)).toBeNull();
      const action = createSkinApplication(entitled, theme.id);
      expect(action).toEqual({ type: "patch", data: { skin: theme.id } });
      const next = reducer(entitled, action!);
      expect(next.skin).toBe(theme.id);
      expect({ ...next, skin: entitled.skin }).toEqual(entitled);
    }
    expect(state).toEqual(before);
    expect(createSkinApplication(state, state.skin)).toBeNull();
    expect(createSkinApplication(state, "不存在的车衣")).toBeNull();
  });

  it("绑定手机在驾驶、未知、接管及待恢复状态禁选禁应用，驻车主动恢复后解锁", () => {
    const state = { ...initialState(), bound: true };
    const target = skins.find(theme => theme.id !== state.skin)!;
    const restricted: DemoState[] = [
      ...(["driving", "unknown", "takeover"] as const).map(vehicle => ({
        ...state,
        vehicle,
      })),
      { ...state, resumeNeeded: true },
    ];
    for (const current of restricted) {
      expect(createSkinApplication(current, target.id)).toBeNull();
      const html = renderGallery(current);
      const buttons = themeButtons(html);
      expect(buttons).toHaveLength(13);
      for (const button of buttons) expect(button).toContain('disabled=""');
      expect(html).toMatch(/class="wrap-gallery-apply"[^>]*disabled=""/);
      expect(html).toContain("请安全驻车并主动恢复后，再选择或应用车衣");
    }
    const parkedPending = reducer(
      { ...state, vehicle: "driving", resumeNeeded: true },
      { type: "vehicle", value: "parked" }
    );
    expect(createSkinApplication(parkedPending, target.id)).toBeNull();
    const resumed = reducer(parkedPending, { type: "resume" });
    expect(createSkinApplication(resumed, target.id)?.data).toEqual({
      skin: target.id,
    });
    for (const button of themeButtons(renderGallery(resumed)))
      expect(button).not.toContain('disabled=""');
  });

  it("文化页与我的卡片复用同一图库，保留公开主题与数字车贴且不泄漏私人资料", () => {
    const state = {
      ...initialState(),
      nickname: "PRIVATE_WRAP_NAME",
      bio: "PRIVATE_WRAP_BIO",
      carAlias: "PRIVATE_WRAP_ALIAS",
    };
    const editor = renderToStaticMarkup(
      <CardEditor state={state} {...callbacks} />
    );
    const culture = renderToStaticMarkup(
      <CultureExplore state={state} {...callbacks} />
    );
    expect(themeButtons(editor)).toHaveLength(13);
    expect(themeButtons(culture)).toHaveLength(13);
    expect(editor).not.toContain("cds-theme-rail");
    expect(editor).toContain("帮助装备登记");
    expect(editor).toContain("数字车贴编辑");
    expect(culture).toContain("也来看看大家的车");
    expect(culture).toContain("选一句数字车贴");
    expect(culture).toContain("车还小，不太懂事");
    for (const privateText of [state.nickname, state.bio, state.carAlias])
      expect(culture).not.toContain(privateText);
  });

  it("使用新的共享skin渲染时，当前应用标识与大图预览都读取该款", () => {
    const state = initialState();
    const theme = skins.find(item => item.category === "游戏像素")!;
    const html = renderGallery({ ...state, skin: theme.id });
    expect(html).toMatch(
      new RegExp(`aria-label="当前应用的车衣"[^>]*>.*?<b>${theme.label}</b>`)
    );
    expect(html).toContain(
      `aria-label="预览${theme.label}车衣，当前应用" aria-pressed="true"`
    );
    expect(html).toContain("与当前应用一致");
    expect(html).toContain(theme.description);
  });
});
