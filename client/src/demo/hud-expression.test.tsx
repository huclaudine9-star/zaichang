import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import HUD, { displayLayer, hudStickerPresets } from "./HUD";
import { layoutMarker, markerMeaning } from "./ARScene";
import { getARMarkers, getOwnHUDExpression } from "./ar";
import { skins } from "./cards";
import { initialState, type DemoState } from "./model";
import { getDigitalSticker } from "./stickers";

const renderHUD = (state: DemoState) =>
  renderToStaticMarkup(
    <HUD
      state={state}
      dispatch={() => {}}
      notify={() => {}}
      phonePage="nearby"
      setPhonePage={() => {}}
    />
  );
const ownEdge = (html: string) =>
  html.slice(html.indexOf('<aside class="ar-own-edge"'), html.indexOf('</aside>'));

describe("HUD：本机装扮预览与自述，不冒充视频车况", () => {
  it("默认私有设置在原片外可看自己，显示当前许可而非自动公开", () => {
    const state = initialState();
    const before = JSON.stringify(state);
    const expression = getOwnHUDExpression(state, 2);
    expect(expression.theme?.id).toBe(state.skin);
    expect(expression.sticker?.text).toBe(state.drivingSticker);
    expect(expression.publicTheme).toBeNull();
    expect(expression.publicSticker).toBeNull();
    const html = renderHUD(state);
    const edge = ownEdge(html);
    expect(edge).toContain("我的当前装扮 · 仅本机预览 · 不绑定视频车辆");
    expect(edge).toContain(state.skin);
    expect(edge).toContain(state.drivingSticker);
    expect(edge).toContain("主题未对外公开；车贴未对外公开");
    expect(edge).not.toContain("<button");
    expect(html.indexOf('class="ar-own-edge"')).toBeLessThan(
      html.indexOf('class="ar-control-panel"')
    );
    const recording = html.slice(
      html.indexOf('class="hud-scene'),
      html.indexOf('<aside class="ar-own-edge"')
    );
    expect(recording).not.toContain(state.skin);
    expect(recording).not.toContain('data-own-theme');
    expect(recording).not.toContain("<img");
    expect(JSON.stringify(state)).toBe(before);
  });

  it("共享skin切换直接改变本车小签，既有IP图和基础主题均复用原资产", () => {
    const initial = initialState();
    const originalMarker = getARMarkers(initial, 2, 2)[0];
    for (const skinId of ["Chiikawa软萌出走", "Hello Kitty蝴蝶结", "海岸线"]) {
      const state = { ...initial, skin: skinId };
      const skin = skins.find(item => item.id === skinId)!;
      const expression = getOwnHUDExpression(state, 2);
      expect(expression.theme).toEqual(skin);
      const edge = ownEdge(renderHUD(state));
      expect(edge).toContain(`data-own-theme="${skinId}"`);
      if (skin.image) expect(edge).toContain(skin.image);
      else expect(edge).not.toContain("<img");
      expect(getARMarkers(state, 2, 2)[0]).toEqual(originalMarker);
    }
  });

  it("主题和车贴各自授权，本机可预览不替代任一对外许可", () => {
    for (const themePublic of [false, true]) {
      for (const stickerPublic of [false, true]) {
        const state = {
          ...initialState(),
          carVisibility: themePublic ? "授权公开" : "仅自己",
          stickerPublic,
        };
        const expression = getOwnHUDExpression(state, 2);
        expect(Boolean(expression.theme)).toBe(true);
        expect(Boolean(expression.sticker)).toBe(true);
        expect(Boolean(expression.publicTheme)).toBe(themePublic);
        expect(Boolean(expression.publicSticker)).toBe(stickerPublic);
        expect(ownEdge(renderHUD(state))).toContain(
          themePublic ? "主题已对外公开" : "主题未对外公开"
        );
        expect(ownEdge(renderHUD(state))).toContain(
          stickerPublic ? "车贴已对外公开 · 用户自述" : "车贴未对外公开"
        );
      }
    }
    expect(getOwnHUDExpression({ ...initialState(), carVisibility: "本次活动成员" }, 2).publicTheme).toBeNull();
    expect(getOwnHUDExpression({ ...initialState(), stickerPublic: true, drivingSticker: "  " }, 2).publicSticker).toBeNull();
  });

  it("专注、未知、接管、驻车待恢复与guest撤下主题和车贴，许可偏好不丢失", () => {
    const publicState: DemoState = {
      ...initialState(),
      carVisibility: "授权公开",
      stickerPublic: true,
    };
    const states: DemoState[] = [
      { ...publicState, hudLayer: 1 },
      { ...publicState, vehicle: "unknown" },
      { ...publicState, vehicle: "takeover" },
      { ...publicState, resumeNeeded: true },
      { ...publicState, driverId: "guest" },
    ];
    for (const state of states) {
      const before = JSON.stringify(state);
      const layer = displayLayer(state);
      const expression = getOwnHUDExpression(state, layer);
      expect(layer).toBe(1);
      expect(expression.theme).toBeNull();
      expect(expression.sticker).toBeNull();
      expect(expression.publicTheme).toBeNull();
      expect(expression.publicSticker).toBeNull();
      expect(expression.hiddenReason).toBeTruthy();
      const edge = ownEdge(renderHUD(state));
      expect(edge).toContain("主题已授权 · 当前撤下");
      expect(edge).toContain("车贴已授权 · 当前撤下");
      expect(edge).not.toContain('data-own-theme');
      expect(edge).not.toContain(state.skin);
      expect(getARMarkers(state, layer, 2)).toEqual([]);
      expect(JSON.stringify(state)).toBe(before);
    }
    // Calling the marker function directly also cannot bypass the guest lock.
    expect(getARMarkers(states[4], 3, 2)).toEqual([]);
  });

  it("通勤和辅助驾驶是简短自述演练，不写入真实车况、本车车贴或权限", () => {
    const state = initialState();
    const before = JSON.stringify(state);
    const commute = hudStickerPresets.find(preset => preset.id === "commute")!;
    const assisted = hudStickerPresets.find(preset => preset.id === "assisted")!;
    for (const preset of [commute, assisted]) {
      const marker = getARMarkers(state, 2, 2, true, preset.overrides)[0];
      expect(marker.sticker).toBe(preset.example);
      expect(getDigitalSticker(preset.example).category).toBe("此刻节奏");
      expect(layoutMarker(marker, { width: 960, height: 424 })).not.toBeNull();
      expect(marker).not.toHaveProperty("adas");
      expect(marker).not.toHaveProperty("vehicle");
      expect(getARMarkers(state, 2, 28, true, preset.overrides)).toEqual([]);
      expect(getARMarkers(state, 2, 2, false, preset.overrides)).toEqual([]);
    }
    expect(markerMeaning(getARMarkers(state, 2, 2, true, commute.overrides)[0])).toBe("通勤自述 · 不赋路权");
    expect(markerMeaning(getARMarkers(state, 2, 2, true, assisted.overrides)[0])).toBe("用户自述 · 非ADAS车况");
    const html = renderHUD(state);
    expect(html).toContain("不获取真实ADAS状态");
    expect(html).toContain("不表示驾驶者可脱离注意");
    expect(html).toContain("通勤不要求让路、不赋予路权");
    expect(JSON.stringify(state)).toBe(before);
  });

  it("驾驶限幅为附近档，本机只有小主题与短句，不打开完整卡片或驾驶社交", () => {
    const state: DemoState = {
      ...initialState(),
      vehicle: "driving",
      bound: true,
      resumeNeeded: true,
      hudLayer: 3,
      drivingSticker: "辅助驾驶中，请勿打扰",
    };
    expect(displayLayer(state)).toBe(2);
    const edge = ownEdge(renderHUD(state));
    expect(edge).toContain(state.skin);
    expect(edge).toContain(state.drivingSticker);
    expect(edge).not.toContain("<button");
    expect(edge).not.toContain("unified-card");
    expect(renderHUD(state)).toMatch(/class="hud-phone-button" disabled=""/);
    expect(getARMarkers(state, 3, 2)[0].topic).toBeUndefined();
  });
});
