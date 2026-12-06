import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  activities,
  allActivities,
  canJoin,
  currentRegistration,
  getActivity,
  initialState,
  memberCount,
  reducer,
  type Activity,
} from "./model";
import { scopeContains } from "./geo";
import { getVisibleResources, resourceCategories } from "./resource-catalog";
import ResourceHome from "./ResourceHome";
import TogetherExplore from "./TogetherExplore";
import GroupComposer from "./GroupComposer";
import MoveScanner, { parseMoveCode } from "./MoveScanner";
import Phone from "./Phone";
import Cockpit, { createCockpitReply } from "./Cockpit";
import HUD from "./HUD";
import { requestStatusLabel, type NearRequest } from "./nearby";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  setPhonePage: () => {},
  onView: () => {},
  onActivity: () => {},
  onCreated: () => {},
  onMyActivities: () => {},
};
const localGroup = (): Activity => ({
  id: "local-community-test",
  title: "一起做圣诞小挂件",
  subtitle: "本地演示组局",
  topic: "节日",
  time: "2026-12-12 14:00",
  duration: "60 分钟",
  place: "漕河泾公园周边 · 公共活动桌（待确认）",
  area: "漕河泾公园",
  members: 0,
  capacity: 6,
  host: "PRIVATE_ORGANIZER",
  image: "",
  icon: "gift",
  color: "#DCE5FA",
  condition: "公共场地与材料待确认，自愿参与。",
});

describe("在地社区与资源共享", () => {
  it("默认公园附近，全上海是包含本地的更大范围", () => {
    const state = initialState();
    expect(state.place).toBe("漕河泾公园");
    expect(scopeContains("漕河泾公园 · 公共区域", "上海市")).toBe(true);
    expect(scopeContains("上海市 · 徐汇", "漕河泾公园")).toBe(false);
    const local = getVisibleResources(state);
    const city = getVisibleResources({ ...state, place: "上海市" });
    expect(city.length).toBeGreaterThan(local.length);
    for (const item of local)
      expect(city.map(record => record.id)).toContain(item.id);
    for (const category of resourceCategories)
      expect(
        local.filter(item => item.category === category.id).length
      ).toBeGreaterThanOrEqual(3);
  });
  it("资源首页多条登记，只在顶部有扫码挪车，设备不附挪车按钮", () => {
    const html = renderToStaticMarkup(
      <ResourceHome state={initialState()} {...callbacks} />
    );
    expect(html).toContain("漕河泾公园");
    expect(html).toContain("上海市");
    expect(html).toContain("应急启动电源");
    expect(html).toContain("充气泵");
    expect(html).toContain("千斤顶");
    expect(html.match(/(?:扫码)?联系挪车/g)?.length).toBe(1);
    expect(html).not.toContain("湖畔公园");
    expect(html).not.toContain("城市驿站");
  });
  it("精选页参考双入口和紧凑列表，按范围显示示例活动", () => {
    const state = initialState();
    const html = renderToStaticMarkup(
      <TogetherExplore state={state} {...callbacks} />
    );
    for (const title of ["一起出去玩", "精选活动", "我要组局", "我的活动"])
      expect(html).toContain(title);
    for (const id of ["thanksgiving", "christmas", "padel", "pickle", "gaming"])
      expect(html).toContain(getActivity(state, id)!.title);
    const city = renderToStaticMarkup(
      <TogetherExplore state={{ ...state, place: "上海市" }} {...callbacks} />
    );
    expect(city).toContain(
      activities.find(item => item.id === "cricket")!.title
    );
    expect(html).not.toContain('src=""');
  });
  it("扫码只允许公开白名单，不访问输入URL，识别前没有挪车表单", () => {
    const state = initialState();
    expect(parseMoveCode(state, "zaichang:move:camp-host")).toBe("camp-host");
    expect(parseMoveCode(state, "zaichang:move:family-host")).toBe(
      "family-host"
    );
    expect(parseMoveCode(state, "zaichang:move:dog-host")).toBeNull();
    expect(parseMoveCode(state, "https://example.com")).toBeNull();
    expect(
      parseMoveCode(
        { ...state, bound: true, vehicle: "driving" },
        "zaichang:move:camp-host"
      )
    ).toBeNull();
    const html = renderToStaticMarkup(
      <MoveScanner state={state} {...callbacks} />
    );
    expect(html).toContain("扫码联系挪车");
    expect(html).not.toContain("具体挪车原因");
  });
  it("组局保存可再查看，发起人计一位，不泄漏私人昵称或自动开权限", () => {
    const state = { ...initialState(), nickname: "PRIVATE_NICKNAME" };
    const group = localGroup();
    const next = reducer(state, { type: "create-activity", activity: group });
    expect(getActivity(next, group.id)?.host).toBe("本次组局人");
    expect(allActivities(next).length).toBe(activities.length + 1);
    expect(currentRegistration(next)?.id).toBe(group.id);
    expect(memberCount(next, getActivity(next, group.id)!)).toBe(1);
    expect(next.profileVisibility).toBe("仅自己");
    expect(next.stickerPublic).toBe(false);
    expect(reducer(next, { type: "create-activity", activity: group })).toBe(
      next
    );
    expect(canJoin(next, group.id)).toBe(false);
    const html = renderToStaticMarkup(
      <Phone state={next} phonePage="detail" {...callbacks} />
    );
    expect(html).toContain(group.title);
    expect(html).not.toContain("PRIVATE_NICKNAME");
    expect(html).not.toContain("PRIVATE_ORGANIZER");
    expect(html).not.toContain('src=""');
  });
  it("中控预设回复进入手机群也不带出私有昵称", () => {
    const group = localGroup();
    const next = reducer(
      { ...initialState(), nickname: "SECRET_COCKPIT_NICKNAME" },
      { type: "create-activity", activity: group }
    );
    const replied = reducer(next, {
      type: "patch",
      data: {
        messages: [
          ...next.messages,
          createCockpitReply(group.id, "收到集合信息"),
        ],
      },
    });
    const html = renderToStaticMarkup(
      <Phone phonePage="together" state={replied} {...callbacks} />
    );
    expect(html).toContain("收到集合信息");
    expect(html).toContain("我 · 预设回复");
    expect(html).not.toContain("SECRET_COCKPIT_NICKNAME");
    expect(replied.profileVisibility).toBe("仅自己");
  });
  it("物资已交付但问题未解决时，首页只确认收到资源", () => {
    const request: NearRequest = {
      id: "delivered-resource",
      target: "camp-host",
      sender: "self",
      kind: "resource",
      topic: "已收到工具，问题仍未解决",
      status: "resolved",
      problemResult: "unresolved",
      messages: [],
    };
    expect(requestStatusLabel(request)).toBe("请求者已确认收到资源");
    expect(requestStatusLabel({ ...request, kind: "move" })).toBe(
      "请求者已核实解决"
    );
    const html = renderToStaticMarkup(
      <ResourceHome
        state={{ ...initialState(), nearRequests: [request] }}
        {...callbacks}
      />
    );
    expect(html).toContain("请求者已确认收到资源");
    expect(html).not.toContain("请求者已核实解决");
  });
  it("新组局同时进入活动列表、中控待办与模拟公共目的地", () => {
    const group = localGroup();
    const next = reducer(initialState(), {
      type: "create-activity",
      activity: group,
    });
    const list = renderToStaticMarkup(
      <TogetherExplore state={next} {...callbacks} />
    );
    expect(list).toContain(group.title);
    const cockpit = renderToStaticMarkup(
      <Cockpit
        phonePage="detail"
        state={{
          ...next,
          handoff: {
            to: "cockpit",
            page: "detail",
            activityId: group.id,
            label: group.title,
          },
        }}
        {...callbacks}
      />
    );
    expect(cockpit).toContain(group.title);
    expect(cockpit).toContain("打开活动待办");
    const hud = renderToStaticMarkup(
      <HUD
        phonePage="detail"
        state={{ ...next, navigation: "accepted" }}
        {...callbacks}
      />
    );
    expect(hud).toContain(group.place);
    expect(hud).not.toContain("PRIVATE_ORGANIZER");
  });
  it("组局拒绝容量、范围和驾驶锁止异常，取消后不保留群访问", () => {
    const state = initialState(),
      group = localGroup();
    expect(
      reducer(state, {
        type: "create-activity",
        activity: { ...group, capacity: 1 },
      })
    ).toBe(state);
    expect(
      reducer(state, {
        type: "create-activity",
        activity: { ...group, area: "上海市" },
      })
    ).toBe(state);
    const driving = { ...state, bound: true, vehicle: "driving" as const };
    expect(reducer(driving, { type: "create-activity", activity: group })).toBe(
      driving
    );
    const next = reducer(state, { type: "create-activity", activity: group });
    const left = reducer(next, { type: "leave", id: group.id });
    expect(left.registrations).not.toContain(group.id);
    expect(left.messages.some(message => message.activityId === group.id)).toBe(
      false
    );
  });
  it("组局表单明确本地演示与六个主题，不依赖私有资料", () => {
    const html = renderToStaticMarkup(
      <GroupComposer
        state={{ ...initialState(), nickname: "SECRET_CREATOR" }}
        {...callbacks}
      />
    );
    expect(html).toContain("我要组局");
    for (const title of ["圣诞", "板球", "板式网球", "皮克球", "王者荣耀"])
      expect(html).toContain(title);
    expect(html).not.toContain("SECRET_CREATOR");
  });
});
