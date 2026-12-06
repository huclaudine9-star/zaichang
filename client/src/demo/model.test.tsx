import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  activities,
  initialState,
  locked,
  memberCount,
  reducer,
  type DemoState,
  type Page,
} from "./model";
import Phone from "./Phone";
import Cockpit from "./Cockpit";

function render(
  state: DemoState,
  page: Page = "nearby",
  terminal: "phone" | "cockpit" = "phone"
) {
  const props = {
    state,
    phonePage: page,
    dispatch: () => {},
    notify: () => {},
    setPhonePage: () => {},
  };
  return renderToStaticMarkup(
    terminal === "phone" ? <Phone {...props} /> : <Cockpit {...props} />
  );
}

describe("本地报名与共享活动状态", () => {
  it("重复报名不重复占位", () => {
    const once = reducer(initialState(), { type: "join", id: "music" });
    expect(reducer(once, { type: "join", id: "music" })).toBe(once);
    expect(memberCount(once, activities[0])).toBe(4);
  });
  it("同行人数计入显示容量，超限请求不录入", () => {
    const state = reducer(initialState(), {
      type: "join",
      id: "family",
      party: 3,
    });
    expect(state.partySizes.family).toBe(3);
    expect(memberCount(state, activities[3])).toBe(7);
    expect(
      reducer(initialState(), { type: "join", id: "dogs", party: 3 })
        .registrations
    ).toEqual([]);
  });
  it("取消清除本场准备与访问数据，不影响另一场", () => {
    let state = reducer(initialState(), { type: "join", id: "music" });
    state = reducer(state, { type: "join", id: "dogs" });
    state = reducer(state, { type: "prepare", key: "music:water" });
    state = reducer(state, { type: "prepare", key: "dogs:time" });
    state = reducer(state, { type: "leave", id: "music" });
    expect(state.registrations).toEqual(["dogs"]);
    expect(state.prepared).toEqual(["dogs:time"]);
    expect(state.messages.every(m => m.activityId !== "music")).toBe(true);
    const html = render(state, "together");
    expect(html).toContain(activities[1].title);
    expect(html).not.toContain(activities[0].title);
  });
  it("活动群只显示本场消息", () => {
    const state = reducer(initialState(), { type: "join", id: "music" });
    const html = render(state, "together");
    expect(html).toContain("不用自我介绍");
    expect(html).not.toContain("欢迎来漕河泾公园 · 公共步道");
  });
  it("未报名或已结束不能修改准备项", () => {
    const initial = initialState();
    expect(reducer(initial, { type: "prepare", key: "music:water" })).toBe(
      initial
    );
    const ended = {
      ...reducer(initial, { type: "join", id: "music" }),
      ended: ["music"],
    };
    expect(reducer(ended, { type: "prepare", key: "music:water" })).toBe(ended);
  });
  it("兑换仅扣一次，也不能负余额", () => {
    const once = reducer(initialState(), { type: "redeem" });
    expect(once.credits).toBe(5);
    expect(reducer(once, { type: "redeem" })).toBe(once);
    const low = { ...initialState(), credits: 2 };
    expect(reducer(low, { type: "redeem" })).toBe(low);
  });
  it("换活动使导航回执和当前关系状态复位", () => {
    const state = reducer(
      {
        ...initialState(),
        navigation: "accepted",
        contact: "pending",
        reinvite: true,
      },
      { type: "patch", data: { selected: "dogs" } }
    );
    expect(state.navigation).toBe("idle");
    expect(state.contact).toBe("none");
    expect(state.reinvite).toBe(false);
  });
  it("转手机待办不自动报名或开始导航", () => {
    const state = reducer(initialState(), {
      type: "patch",
      data: {
        selected: "dogs",
        handoff: {
          to: "phone",
          page: "detail",
          activityId: "dogs",
          label: "狗狗活动",
        },
      },
    });
    expect(state.registrations).toEqual([]);
    expect(state.navigation).toBe("idle");
    expect(state.handoff?.page).toBe("detail");
  });
});

describe("驻车收屏边界", () => {
  for (const vehicle of ["driving", "unknown", "takeover"] as const) {
    it(`${vehicle}：中控不显示人物活动，绑定手机也锁止`, () => {
      let state = reducer(
        { ...initialState(), bound: true, discoverable: true },
        { type: "vehicle", value: vehicle }
      );
      expect(state.discoverable).toBe(false);
      expect(locked(state, "cockpit")).toBe(true);
      expect(locked(state, "phone")).toBe(true);
      expect(render(state, "nearby", "cockpit")).not.toContain(
        "我的车与数字车贴"
      );
      expect(render(state)).not.toContain("附近资源首页");
      state = reducer(state, { type: "patch", data: { discoverable: true } });
      expect(state.discoverable).toBe(false);
    });
  }
  it("回驻车仍需主动恢复，驾驶中resume无效", () => {
    let state = reducer(initialState(), { type: "vehicle", value: "driving" });
    expect(reducer(state, { type: "resume" })).toBe(state);
    state = reducer(state, { type: "vehicle", value: "parked" });
    expect(locked(state, "cockpit")).toBe(true);
    expect(render(state, "nearby", "cockpit")).toContain("继续驻车体验");
    expect(locked(reducer(state, { type: "resume" }), "cockpit")).toBe(false);
  });
  it("未绑定手机不模拟识别驾驶者", () => {
    const state = reducer(initialState(), {
      type: "vehicle",
      value: "driving",
    });
    expect(locked(state, "phone")).toBe(false);
    expect(render(state)).toContain("附近资源首页");
  });
  it("重置回到私有、未报名、未导航的展示初态", () => {
    const state = reducer(
      {
        ...initialState(),
        registrations: ["music"],
        bound: true,
        carVisibility: "授权公开",
      },
      { type: "reset" }
    );
    expect(state).toEqual(initialState());
  });
});

import { currentRegistration, canJoin } from "./model";

describe("只读验收问题的针对性回归", () => {
  it("两端使用同一已报名回退场次，再结束时同步关系归属", () => {
    let state = reducer(initialState(), { type: "join", id: "camp" });
    state = reducer(state, { type: "join", id: "music" });
    state = reducer(state, { type: "patch", data: { selected: "dogs" } });
    const activity = currentRegistration(state)!;
    expect(activity.id).toBe("camp");
    state = reducer(state, {
      type: "patch",
      data: { selected: activity.id, ended: [activity.id] },
    });
    const html = render(state, "connections");
    expect(html).toContain("阿岚");
    expect(html).toContain("露营主题");
    expect(html).not.toContain("狗狗主题");
  });
  it("手机与reducer共用容量资格，不接受亲子弹层带来的狗狗四人报名", () => {
    const state = { ...initialState(), selected: "dogs" };
    expect(canJoin(state, "dogs", 4)).toBe(false);
    expect(reducer(state, { type: "join", id: "dogs", party: 4 })).toBe(state);
    expect(canJoin(state, "dogs", 2)).toBe(true);
  });
  it("已报名的选场优先于回退，不受活动目录顺序影响", () => {
    let state = reducer(initialState(), { type: "join", id: "camp" });
    state = reducer(state, { type: "join", id: "music" });
    state = reducer(state, { type: "patch", data: { selected: "music" } });
    expect(currentRegistration(state)?.id).toBe("music");
  });
});
