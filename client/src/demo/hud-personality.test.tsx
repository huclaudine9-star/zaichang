import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import HUD, { displayLayer, hudStickerPresets } from "./HUD";
import { layoutMarker, markerMeaning } from "./ARScene";
import { AR_VIDEO_URL, arTracks, getARMarkers } from "./ar";
import { initialState, type DemoState } from "./model";
import * as nearby from "./nearby";
import {
  digitalStickers,
  getDigitalSticker,
  stickerCategories,
} from "./stickers";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  phonePage: "nearby" as const,
  setPhonePage: () => {},
};
const renderHUD = (state: DemoState) =>
  renderToStaticMarkup(<HUD state={state} {...callbacks} />);
const humor = hudStickerPresets[0].overrides;
const identity = hudStickerPresets[2].overrides;

afterEach(() => vi.restoreAllMocks());

describe("HUD：有意义的虚构车贴演练", () => {
  it("远光幽默、新手与身份自述都有完整短句和有意义符号，无急刹威胁", () => {
    for (const text of ["请把远光用在投资上", "前途很亮，不用远光"]) {
      expect(getDigitalSticker(text)).toMatchObject({
        text,
        hudText: text,
        category: "有点好笑",
        symbol: "light",
      });
    }
    expect(getDigitalSticker("新手在线，请多关照")).toMatchObject({
      hudText: "新手在线，请多关照",
      symbol: "rookie",
    });
    expect(getDigitalSticker("军人自述，愿普通协助")).toEqual({
      text: "军人自述，愿普通协助",
      hudText: "军人自述，愿普通协助",
      category: "身份自述",
      symbol: "help",
    });
    expect(stickerCategories).toContain("身份自述");
    expect(JSON.stringify([digitalStickers, hudStickerPresets])).not.toMatch(
      /急刹|急停|认证军人|医疗资质|保证救援|✓|✔/
    );
  });

  it("五种预设只替换原有有效对象的车贴，不改变轨迹、身份或资源状态", () => {
    const state = initialState();
    const before = JSON.stringify(state);
    const original = getARMarkers(state, 2, 2)[0];
    for (const preset of hudStickerPresets) {
      const marker = getARMarkers(state, 2, 2, true, preset.overrides)[0];
      const sticker = getDigitalSticker(preset.overrides[original.cardId]);
      expect(marker).toEqual({
        ...original,
        sticker: sticker.hudText,
        symbol: sticker.symbol,
      });
    }
    expect(JSON.stringify(state)).toBe(before);
    expect(getARMarkers(state, 2, 2, true, {})).toEqual([original]);
    expect(
      getARMarkers(state, 2, 2, true, {
        self: "军人自述，愿普通协助",
        unknown: "新手在线，请多关照",
      })
    ).toEqual([original]);
    expect(
      getARMarkers(state, 2, 2, true, { [original.cardId]: "  " })
    ).toEqual([original]);
    expect(getARMarkers(state, 2, 2, true, undefined)).toEqual([original]);
  });

  it.each([
    "car-private",
    "sticker-private",
    "presence-private",
    "empty-sticker",
    "missing",
    "self",
  ])("覆盖文案不能绕过原权限：%s", restriction => {
    const originalGetSpot = nearby.getSpot;
    vi.spyOn(nearby, "getSpot").mockImplementation((state, cardId) => {
      const spot = originalGetSpot(state, cardId);
      if (!spot || restriction === "missing") return undefined;
      return {
        ...spot,
        presencePublic: restriction !== "presence-private",
        card: {
          ...spot.card,
          id: restriction === "self" ? "self" : spot.card.id,
          carVisibility:
            restriction === "car-private" ? "仅自己" : spot.card.carVisibility,
          stickerPublic: restriction !== "sticker-private",
          drivingSticker:
            restriction === "empty-sticker" ? "  " : spot.card.drivingSticker,
        },
      };
    });
    expect(getARMarkers(initialState(), 2, 2, true, identity)).toEqual([]);
  });

  it("原片各段都可演练，跟踪失效、未标注时段或关闭绑定不保留覆盖身份", () => {
    for (const track of arTracks) {
      const marker = getARMarkers(
        initialState(),
        2,
        track.start,
        true,
        identity
      )[0];
      expect(marker?.cardId).toBe(track.cardId);
      expect(marker?.symbol).toBe("help");
    }
    for (const time of [0, 28, 60, 89, Number.NaN])
      expect(getARMarkers(initialState(), 2, time, true, identity)).toEqual([]);
    expect(getARMarkers(initialState(), 2, 2, false, identity)).toEqual([]);
    expect(getARMarkers(initialState(), 1, 2, true, identity)).toEqual([]);
  });

  it("未知、接管和驻车待恢复撤标，驾驶仍只显示有效低密度车贴", () => {
    for (const state of [
      { ...initialState(), vehicle: "unknown" as const },
      { ...initialState(), vehicle: "takeover" as const },
      { ...initialState(), resumeNeeded: true },
    ]) {
      expect(displayLayer(state)).toBe(1);
      expect(getARMarkers(state, 2, 2, true, identity)).toEqual([]);
      expect(renderHUD(state)).not.toContain("ar-overlay");
    }
    const driving: DemoState = {
      ...initialState(),
      vehicle: "driving",
      resumeNeeded: true,
      hudLayer: 3,
    };
    expect(displayLayer(driving)).toBe(2);
    const marker = getARMarkers(driving, 3, 2, true, identity)[0];
    expect(marker.symbol).toBe("help");
    expect(marker.topic).toBeUndefined();
  });

  it("道路标签用意义分类，不把愿意聊天或互助自述变成服务能力", () => {
    const state = initialState();
    const playful = getARMarkers(state, 2, 2, true, humor)[0];
    const beginner = getARMarkers(
      state,
      2,
      2,
      true,
      hudStickerPresets[1].overrides
    )[0];
    const helper = getARMarkers(state, 2, 2, true, identity)[0];
    expect(markerMeaning(playful)).toBe("礼貌提醒");
    expect(markerMeaning(beginner)).toBe("新手 / 实习");
    expect(markerMeaning(helper)).toBe("身份自述 · 未核验");
    expect(markerMeaning(helper)).not.toContain("愿意聊车");
    expect(Object.keys(helper)).not.toContain("equipment");
    expect(Object.keys(helper)).not.toContain("resourceState");
  });

  it("身份最长短句保持12px且完整容纳，标签与车辆分离，放不下即撤标", () => {
    const marker = getARMarkers(initialState(), 2, 2, true, identity)[0];
    const layout = layoutMarker(marker, { width: 960, height: 424 });
    expect(layout).not.toBeNull();
    expect(layout!.label.width - 42).toBeGreaterThanOrEqual(
      Array.from(marker.sticker).length * 12
    );
    expect(layout!.label.x + layout!.label.width).toBeLessThan(layout!.box.x);
    expect(layoutMarker(marker, { width: 100, height: 210 })).toBeNull();
  });

  it("预设控件在道路显示区外、默认趣味远光，保留视频源与自由播放/段落定位", () => {
    const html = renderHUD(initialState());
    expect(html).toContain(AR_VIDEO_URL);
    expect(hudStickerPresets.map(preset => preset.label)).toEqual([
      "趣味远光",
      "新手礼让",
      "互助自述",
      "今天上班很急",
      "辅助驾驶自述",
    ]);
    expect(html).toMatch(
      /hud-sticker-preset-button" aria-pressed="true"><span>趣味远光/
    );
    expect(html).toContain("虚构车贴演练 / PERSONALITY");
    expect(html).toContain("非视频真实身份");
    expect(html).toContain("不是实车行驶操作");
    expect(html).toContain("不发送提醒、不控制远光");
    expect(html).toContain("不代表医疗或救援资质，也不承诺服务");
    expect(html).toContain("播放录制视频");
    expect(html).toContain("定位录制视频时间");
    expect(html).toContain("定位三个离线跟踪演练片段");
    const scene = html.slice(
      html.indexOf('class="hud-scene'),
      html.indexOf('class="ar-control-panel"')
    );
    expect(scene).not.toContain("<button");
    expect(scene).not.toContain("hud-sticker-preset");
    expect(html.indexOf("hud-sticker-presets")).toBeGreaterThan(
      html.indexOf("ar-control-panel")
    );
  });
});
