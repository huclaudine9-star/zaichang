import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { initialState, reducer, type DemoState } from "./model";
import HUD from "./HUD";
import CockpitCenter from "./CockpitCenter";
import Cockpit from "./Cockpit";
import Home from "../pages/Home";
import { getARMarkers } from "./ar";
const callbacks = {
  dispatch: () => {},
  notify: () => {},
  phonePage: "nearby" as const,
  setPhonePage: () => {},
};
const hud = (state: DemoState) =>
  renderToStaticMarkup(<HUD state={state} {...callbacks} />);
describe("三屏现实优先", () => {
  it("主页面有手机中控HUD和三屏对照，默认车辆入口", () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toContain("三屏对照");
    expect(html).toContain("HUD");
    expect(html).toContain("回到附近，让相遇有个开始。");
  });
  it("HUD显示授权状态，不读取人卡私密字段", () => {
    const html = hud({
      ...initialState(),
      bio: "PRIVATE_PERSON",
      hobbies: ["PRIVATE_HOBBY"],
      carNote: "PRIVATE_CAR_NOTE",
    });
    expect(html).toContain("hud-layer-2");
    expect(html).toContain("本车数字车贴");
    expect(html).not.toContain("PRIVATE_PERSON");
    expect(html).not.toContain("PRIVATE_HOBBY");
    expect(html).not.toContain("PRIVATE_CAR_NOTE");
  });
  it("驾驶最多附近档，旧恢复锁不使驾驶HUD完全退为导航", () => {
    const s = reducer(
      { ...initialState(), hudLayer: 3 },
      { type: "vehicle", value: "driving" }
    );
    const html = hud(s);
    expect(html).toContain("hud-layer-2");
    expect(html).toContain("正在载入实景视频");
    expect(getARMarkers(s, 2, 2)[0].alias).toBe("Chiikawa 痛车");
    expect(html).not.toContain("车卡话题 ·");
  });
  it("未知接管和驻车待恢复都撤下附近身份线索", () => {
    for (const s of [
      { ...initialState(), vehicle: "unknown" as const },
      { ...initialState(), vehicle: "takeover" as const },
      { ...initialState(), resumeNeeded: true },
    ]) {
      const html = hud(s);
      expect(html).toContain("hud-layer-1");
      expect(html).not.toContain("Chiikawa 痛车");
      expect(html).not.toContain("Hello Kitty 痛车");
    }
  });
  it("导航必须已有模拟回执，不能无任务生成方向", () => {
    expect(hud(initialState())).toContain("未设置公共目标");
    expect(hud({ ...initialState(), navigation: "submitted" })).toContain(
      "未设置公共目标"
    );
    expect(hud({ ...initialState(), navigation: "accepted" })).toContain(
      "漕河泾公园 · 公共草坪"
    );
  });
  it("中控默认直接展示自己的私有车草稿与帮助装备", () => {
    const html = renderToStaticMarkup(
      <CockpitCenter
        state={{ ...initialState(), carFeatures: ["PRIVATE_FEATURE"] }}
        {...callbacks}
      />
    );
    expect(html).toContain("PRIVATE_FEATURE");
    expect(html).toContain("我的车与数字车贴");
    expect(html).toContain("请求处理");
    expect(html).toContain("随车装备与互助");
  });
  it("手机发送的未报名活动有明确中控待办入口，不自动导航", () => {
    const s = {
      ...initialState(),
      handoff: {
        to: "cockpit" as const,
        page: "detail" as const,
        activityId: "music",
        label: "活动",
      },
    };
    const html = renderToStaticMarkup(<Cockpit state={s} {...callbacks} />);
    expect(html).toContain("手机发来的活动待办");
    expect(html).toContain("打开活动待办");
    expect(html).toContain("移除待办");
    expect(html).toContain("不会新增报名、自动提交目的地或启动导航");
    expect(s.registrations).toEqual([]);
    expect(s.navigation).toBe("idle");
  });
  it("中控活动待办在未知、驾驶、接管或待恢复时保持收起", () => {
    const s = {
      ...initialState(),
      handoff: {
        to: "cockpit" as const,
        page: "detail" as const,
        activityId: "music",
        label: "活动",
      },
    };
    for (const state of [
      { ...s, vehicle: "driving" as const },
      { ...s, vehicle: "unknown" as const },
      { ...s, vehicle: "takeover" as const },
      { ...s, resumeNeeded: true },
    ]) {
      const html = renderToStaticMarkup(
        <Cockpit state={state} {...callbacks} />
      );
      expect(html).not.toContain("手机发来的活动待办");
      expect(html).not.toContain("打开活动待办");
    }
  });
});
