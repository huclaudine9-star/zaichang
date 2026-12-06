import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement, ReactNode } from "react";
import {
  activities,
  canJoin,
  getActivity,
  initialState,
  memberCount,
  reducer,
  type Action,
  type Activity,
  type DemoState,
} from "./model";
import Cockpit, { cockpitPrimarySection } from "./Cockpit";
import CockpitJourney from "./CockpitJourney";

// SSR-only view selection: no DOM, browser or extra test-renderer dependency.
const ssrView = vi.hoisted(() => ({
  section: null as string | null,
  detail: false,
}));
vi.mock("react", async importOriginal => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    useState: (initial: unknown) =>
      react.useState(
        initial === "car" && ssrView.section
          ? ssrView.section
          : initial === false && ssrView.detail
            ? true
            : initial
      ),
  };
});
beforeEach(() => {
  ssrView.section = null;
  ssrView.detail = false;
});
const callbacks = {
  dispatch: () => {},
  notify: () => {},
  phonePage: "nearby" as const,
  setPhonePage: () => {},
};
const cockpit = (state: DemoState, section?: string) => {
  ssrView.section = section ?? null;
  return renderToStaticMarkup(<Cockpit state={state} {...callbacks} />);
};
const localGroup = (): Activity => ({
  ...activities[0],
  id: "local-journey-test",
  title: "自己的周末公共集合点",
  host: "SECRET_HOST",
  image: "",
  area: "漕河泾公园",
  place: "漕河泾公园周边 · 共享空间（待确认）",
  time: "2026-12-12 10:00",
  members: 0,
  capacity: 6,
});

function buttons(node: ReactNode): ReactElement<{
  onClick?: () => void;
  children?: ReactNode;
  "aria-label"?: string;
}>[] {
  if (Array.isArray(node)) return node.flatMap(buttons);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<{
    onClick?: () => void;
    children?: ReactNode;
    "aria-label"?: string;
  }>;
  return [
    ...(element.type === "button" ? [element] : []),
    ...buttons(element.props.children),
  ];
}

describe("中控私人行程草稿的最小共享状态", () => {
  it("初态为空；加入与移出只改变plannedStops，不报名、公开、准备、发消息或启动导航", () => {
    const state = { ...initialState(), nickname: "SECRET_NAME" };
    expect(state.plannedStops).toEqual([]);
    const planned = reducer(state, { type: "plan-stop", id: "music" });
    expect(planned).toEqual({ ...state, plannedStops: ["music"] });
    expect(canJoin(planned, "music")).toBe(true);
    expect(memberCount(planned, activities[0])).toBe(activities[0].members);
    expect(reducer(planned, { type: "prepare", key: "music:water" })).toBe(
      planned
    );
    const removed = reducer(planned, { type: "plan-stop", id: "music" });
    expect(removed).toEqual(state);
  });
  it("不存在的活动ID无法加入；草稿按主动选择顺序保存", () => {
    const state = initialState();
    expect(reducer(state, { type: "plan-stop", id: "missing" })).toBe(state);
    const first = reducer(state, { type: "plan-stop", id: "travel" });
    const second = reducer(first, { type: "plan-stop", id: "music" });
    expect(second.plannedStops).toEqual(["travel", "music"]);
    expect(
      reducer(second, { type: "plan-stop", id: "travel" }).plannedStops
    ).toEqual(["music"]);
  });
  it("新组局进入同一目录，但组局已有报名不代替草稿选择", () => {
    const group = localGroup();
    const created = reducer(initialState(), {
      type: "create-activity",
      activity: group,
    });
    expect(getActivity(created, group.id)?.host).toBe("本次组局人");
    expect(created.registrations).toEqual([group.id]);
    expect(created.plannedStops).toEqual([]);
    const planned = reducer(created, { type: "plan-stop", id: group.id });
    expect(planned).toEqual({ ...created, plannedStops: [group.id] });
    expect(reducer(planned, { type: "plan-stop", id: group.id })).toEqual(
      created
    );
  });
  it("取消报名和移出草稿各自独立，重置清除草稿", () => {
    const joined = reducer(initialState(), { type: "join", id: "music" });
    const planned = reducer(joined, { type: "plan-stop", id: "music" });
    expect(
      reducer(planned, { type: "plan-stop", id: "music" }).registrations
    ).toEqual(["music"]);
    const left = reducer(planned, { type: "leave", id: "music" });
    expect(left.registrations).toEqual([]);
    expect(left.plannedStops).toEqual(["music"]);
    expect(reducer(left, { type: "reset" }).plannedStops).toEqual([]);
  });
  for (const vehicle of ["driving", "unknown", "takeover"] as const) {
    it(`${vehicle}时新增与移出均锁止，未绑定手机也不能改中控草稿`, () => {
      const state = reducer(
        reducer(initialState(), { type: "plan-stop", id: "music" }),
        { type: "vehicle", value: vehicle }
      );
      expect(reducer(state, { type: "plan-stop", id: "dogs" })).toBe(state);
      expect(reducer(state, { type: "plan-stop", id: "music" })).toBe(state);
    });
  }
  it("回驻车后仍需主动恢复，恢复不自动报名或导航", () => {
    let state = reducer(initialState(), { type: "vehicle", value: "driving" });
    state = reducer(state, { type: "vehicle", value: "parked" });
    expect(reducer(state, { type: "plan-stop", id: "music" })).toBe(state);
    state = reducer(state, { type: "resume" });
    const planned = reducer(state, { type: "plan-stop", id: "music" });
    expect(planned).toEqual({ ...state, plannedStops: ["music"] });
  });
});

describe("中控三入口与公共目录SSR", () => {
  it("默认爱车装扮，主导航恰好三栏目；行程、准备与意图只在出去玩栏目内", () => {
    const html = cockpit(initialState());
    for (const text of [
      "我的爱车",
      "一起出去玩",
      "寻求帮助",
      "本车装扮",
      "车卡工具",
      "展开车衣图库 · 预览与应用",
      "编辑数字车贴",
    ])
      expect(html).toContain(text);
    expect(html.match(/cockpit-nav-primary/g)?.length).toBe(3);
    expect(html).toContain("我的车与数字车贴");
    expect(html).not.toContain("公共活动列表");
    expect(html).not.toContain("附近资源首页");
    expect(html).not.toContain("报名准备");
    const journey = cockpit(initialState(), "journey");
    for (const text of ["我的行程", "附近活动", "报名准备", "本次意图"])
      expect(journey).toContain(text);
  });
  it("详情、准备与意图归属一起出去玩，旧工具归爱车，求助有自己的主导航当前态", () => {
    for (const section of ["journey", "nearby", "intent", "mine"] as const) {
      expect(cockpitPrimarySection(section)).toBe("journey");
      const html = cockpit(initialState(), section);
      const nav =
        html.match(/<nav class="cockpit-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";
      expect(nav.match(/aria-current="page"/g)?.length).toBe(1);
      expect(nav).toMatch(
        /cockpit-nav-active[^>]*aria-current="page"[\s\S]*?一起出去玩/
      );
    }
    expect(cockpitPrimarySection("tools")).toBe("car");
    expect(cockpitPrimarySection("help")).toBe("help");
    expect(cockpit(initialState(), "help")).toContain("中控具体问题求助");
  });
  it("未报名仍有紧凑公共活动、时间、人数与集合点，公园/全上海包含关系正确", () => {
    const state = {
      ...initialState(),
      nickname: "SECRET_NAME",
      bio: "SECRET_BIO",
      equipment: ["SECRET_EQUIPMENT"],
    };
    const html = cockpit(state, "nearby");
    expect(html).toContain("公共活动列表");
    expect(html).toContain("加入行程草稿");
    expect(html).toContain("今天 16:00");
    expect(html).toContain("3/6 人");
    expect(html).toContain("漕河泾公园 · 公共草坪");
    for (const id of [
      "music",
      "thanksgiving",
      "christmas",
      "padel",
      "pickle",
      "gaming",
    ])
      expect(html).toContain(getActivity(state, id)!.title);
    expect(html).not.toContain(getActivity(state, "cricket")!.title);
    for (const secret of ["SECRET_NAME", "SECRET_BIO", "SECRET_EQUIPMENT"])
      expect(html).not.toContain(secret);
    const city = cockpit({ ...state, place: "上海市" }, "nearby");
    expect(city).toContain(getActivity(state, "cricket")!.title);
    expect(city).toContain(getActivity(state, "music")!.title);
    expect(city).not.toContain('src=""');
  });
  it("新组局在附近目录和行程中均可见，不把私人主办昵称当公开资料", () => {
    const group = localGroup();
    const created = reducer(initialState(), {
      type: "create-activity",
      activity: group,
    });
    expect(cockpit(created, "nearby")).toContain(group.title);
    const planned = reducer(created, { type: "plan-stop", id: group.id });
    const html = cockpit(planned, "journey");
    expect(html).toContain(group.title);
    expect(html).toContain(group.place);
    expect(html).toContain(group.time);
    expect(html).toContain("1/6 人");
    expect(html).toContain("私人行程草稿，不等于报名");
    expect(html).toContain("本人准备 / 取消");
    expect(html).not.toContain("SECRET_HOST");
    expect(html).not.toContain("模拟提交目的地");
  });
  it("空行程可去附近，已报名事项仍可进入旧本人准备与取消", () => {
    expect(cockpit(initialState(), "journey")).toContain("看附近活动");
    const joined = reducer(initialState(), { type: "join", id: "music" });
    expect(cockpit(joined, "journey")).toContain("本人准备 / 取消");
    const preparation = cockpit(joined, "mine");
    expect(preparation).toContain("本人准备");
    expect(preparation).toContain("取消报名");
    expect(preparation).toContain("带好饮水");
  });
  it("简单活动详情返回原行程或附近页面；复杂活动票卡明确接续手机", () => {
    ssrView.detail = true;
    expect(cockpit(initialState(), "journey")).toContain("返回我的行程");
    expect(cockpit(initialState(), "nearby")).toContain("返回附近活动");
    ssrView.detail = false;
    const nearby = cockpit(initialState(), "nearby");
    expect(nearby).toContain(`${activities[1].title}，接续手机详情`);
  });
  it("驾驶、未知、接管与待恢复收起三入口、行程和公共列表", () => {
    const planned = reducer(initialState(), { type: "plan-stop", id: "music" });
    for (const state of [
      { ...planned, vehicle: "driving" as const },
      { ...planned, vehicle: "unknown" as const },
      { ...planned, vehicle: "takeover" as const },
      { ...planned, resumeNeeded: true },
    ]) {
      const html = cockpit(state, "journey");
      expect(html).not.toContain("私人行程管理");
      expect(html).not.toContain("公共活动列表");
      expect(html).not.toContain("中控页面");
      expect(html).not.toContain(activities[0].title);
    }
  });
});

describe("私人行程目标选择与旧模拟回执接续", () => {
  const surface = (
    state: DemoState,
    targetId: string | null,
    onSelectTarget = (_activity: Activity) => {}
  ) =>
    CockpitJourney({
      state,
      targetId,
      onSelectTarget,
      view: "journey",
      dispatch: () => {},
      notify: () => {},
      onShowNearby: () => {},
      onPreparation: () => {},
      onPhoneActivities: () => {},
      renderActivityTicket: ({ activity }) => <h3>{activity.title}</h3>,
      renderNavigationSummary: ({ activity }) => (
        <span>
          {activity.place} · {state.navigation}
        </span>
      ),
    });
  it("保存集合点不显示导航提交；明确选目标仍不提交，旧提交与接受必须逐步操作", () => {
    let state = reducer(initialState(), { type: "plan-stop", id: "travel" });
    expect(renderToStaticMarkup(surface(state, null))).not.toContain(
      "选中的公共目标"
    );
    let targetId: string | null = null;
    const tree = surface(state, null, activity => {
      targetId = activity.id;
      state = reducer(state, {
        type: "patch",
        data: { selected: activity.id },
      });
    });
    const select = buttons(tree).find(button =>
      renderToStaticMarkup(button).includes("选择公共目标")
    );
    expect(select).toBeDefined();
    select!.props.onClick!();
    expect(targetId).toBe("travel");
    expect(state.navigation).toBe("idle");
    expect(state.registrations).toEqual([]);
    expect(renderToStaticMarkup(surface(state, targetId))).toContain(
      "选中的公共目标"
    );
    const submitted = reducer(state, {
      type: "patch",
      data: { navigation: "submitted" },
    });
    expect(renderToStaticMarkup(surface(submitted, targetId))).toContain(
      "submitted"
    );
    const accepted = reducer(submitted, {
      type: "patch",
      data: { navigation: "accepted" },
    });
    expect(renderToStaticMarkup(surface(accepted, targetId))).toContain(
      "accepted"
    );
    expect(accepted.plannedStops).toEqual(["travel"]);
    expect(accepted.registrations).toEqual([]);
  });
  it("未选中的目标、已移出的集合点或外部换场不误挂回执", () => {
    const state = {
      ...initialState(),
      plannedStops: ["music"],
      navigation: "accepted" as const,
    };
    expect(renderToStaticMarkup(surface(state, null))).not.toContain(
      "选中的公共目标"
    );
    expect(
      renderToStaticMarkup(surface({ ...state, selected: "travel" }, "music"))
    ).not.toContain("选中的公共目标");
    expect(
      renderToStaticMarkup(surface({ ...state, plannedStops: [] }, "music"))
    ).not.toContain("选中的公共目标");
    expect(surface({ ...state, resumeNeeded: true }, "music")).toBeNull();
  });
  it("加入草稿按钮只派发plan-stop，不触发join、patch公开或导航动作", () => {
    const actions: Action[] = [];
    const node = CockpitJourney({
      state: initialState(),
      targetId: null,
      onSelectTarget: () => {},
      view: "nearby",
      dispatch: action => actions.push(action),
      notify: () => {},
      onShowNearby: () => {},
      onPreparation: () => {},
      onPhoneActivities: () => {},
      renderActivityTicket: ({ activity }) => <h3>{activity.title}</h3>,
      renderNavigationSummary: () => null,
    });
    const add = buttons(node).find(
      button =>
        button.props["aria-label"] === `加入行程草稿：${activities[0].title}`
    );
    expect(add).toBeDefined();
    add!.props.onClick!();
    expect(actions).toEqual([{ type: "plan-stop", id: "music" }]);
  });
});

describe("复用旧中控导航回执的显式步骤", () => {
  it("idle只提供提交，submitted等待模拟回执，accepted明确未启动实际路线", () => {
    ssrView.detail = true;
    const state = reducer(initialState(), { type: "plan-stop", id: "music" });
    const idle = cockpit(state, "journey");
    expect(idle).toContain("模拟提交目的地");
    expect(idle).not.toContain("模拟接受回执");
    expect(idle).not.toContain("模拟回执已接受");
    const submitted = cockpit({ ...state, navigation: "submitted" }, "journey");
    expect(submitted).toContain("等待模拟回执");
    expect(submitted).toContain("模拟接受回执");
    expect(submitted).not.toContain("模拟回执已接受");
    const accepted = cockpit({ ...state, navigation: "accepted" }, "journey");
    expect(accepted).toContain("模拟回执已接受");
    expect(accepted).toContain("未启动实际路线");
    expect(accepted).not.toContain("模拟接受回执");
    expect(state.registrations).toEqual([]);
    expect(state.profileVisibility).toBe("仅自己");
  });
});
