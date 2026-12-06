import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Phone from "./Phone";
import ResourceHome from "./ResourceHome";
import CultureExplore from "./CultureExplore";
import TogetherExplore from "./TogetherExplore";
import CarActions from "./CarActions";
import CardStudio from "./CardStudio";
import {
  activities,
  initialState,
  primaryPage,
  secondaryBackPage,
  getCardReturnTarget,
  type Page,
} from "./model";
import { getVisibleResources } from "./resource-catalog";
import { requestAllowed } from "./nearby";
import { scopeContains } from "./geo";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  setPhonePage: () => {},
  onView: () => {},
  onActivity: () => {},
};
const renderPhone = (page: Page, state = initialState()) =>
  renderToStaticMarkup(<Phone state={state} phonePage={page} {...callbacks} />);

describe("资源直达与三个主栏目", () => {
  it("三个底部按钮分别是寻求帮助、一起出去玩与装扮爱车", () => {
    for (const page of ["nearby", "together", "culture"] as const) {
      const html = renderPhone(page);
      const nav =
        html.match(/<nav class="phone-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
      expect(nav.match(/<button/g)).toHaveLength(3);
      for (const label of ["寻求帮助", "一起出去玩", "装扮爱车"])
        expect(nav).toContain(label);
      expect(nav).toContain('aria-current="page"');
      expect(nav).not.toContain("文化表达");
    }
  });
  it("资源首页覆盖指定的八类物资，自己无需先公开或报名", () => {
    const state = initialState();
    const html = renderToStaticMarkup(
      <ResourceHome state={state} {...callbacks} />
    );
    for (const name of [
      "AED",
      "血氧仪",
      "心电监护仪",
      "溺水",
      "急救药箱",
      "220V",
      "便携氧气瓶",
      "火灾",
    ])
      expect(html).toContain(name);
    expect(state.registrations).toEqual([]);
    expect(state.carVisibility).toBe("仅自己");
    expect(state.profileVisibility).toBe("仅自己");
    expect(html).not.toContain("尚未开放的车辆卡");
    expect(html).not.toContain("保证可用");
    expect(html).toContain("AED 快速查询");
    expect(html).toContain("资源核对与取送说明");
  });
  it("资源目录与当前场所、公开车卡和独立联系许可一致", () => {
    for (const place of ["漕河泾公园", "上海市"]) {
      const state = { ...initialState(), place };
      const resources = getVisibleResources(state);
      expect(resources.length).toBeGreaterThan(0);
      for (const resource of resources) {
        expect(scopeContains(resource.place, place)).toBe(true);
        expect(requestAllowed(state, resource.target, "resource")).toBe(true);
      }
    }
  });
  it("无需车卡即可直接展开资源核对与独立挪车表单", () => {
    const state = initialState();
    const resource = renderToStaticMarkup(
      <CarActions
        state={state}
        cardId="family-host"
        resourceName="心电监护仪"
        initialKind="resource"
        compact
        {...callbacks}
      />
    );
    expect(resource).toContain("请核对心电监护仪的当前状况、数量与取送方式");
    expect(resource).toContain("资源持有人");
    expect(resource).toContain("确认提交资源请求");
    expect(resource).not.toContain("赠 1 credit");
    const move = renderToStaticMarkup(
      <CarActions
        state={state}
        cardId="family-host"
        initialKind="move"
        compact
        {...callbacks}
      />
    );
    expect(move).toContain("具体挪车原因");
    expect(move).toContain("工具接收人");
    expect(move).toContain("确认提交挪车请求");
    expect(requestAllowed(state, "family-host", "chat")).toBe(false);
  });
  it("零报名结伴页仍显示全部邀请，不再显示大段空态", () => {
    const state = initialState();
    const html = renderToStaticMarkup(
      <TogetherExplore state={state} {...callbacks} />
    );
    for (const activity of activities.filter(item =>
      scopeContains(item.area ?? item.place, state.place)
    ))
      expect(html).toContain(activity.title);
    expect(renderPhone("together")).not.toContain("你的下一次相遇，还没开始");
    expect(state.registrations).toEqual([]);
    expect(state.contact).toBe("none");
  });
  it("装扮页直接展示共享本车主题，看看我的车与公开灵感各有入口", () => {
    const state = { ...initialState(), skin: "Hello Kitty" };
    const html = renderPhone("culture", state);
    const own =
      html.match(/aria-label="本车当前装扮">([\s\S]*?)<\/section>/)?.[1] ?? "";
    expect(own).toContain("Hello Kitty");
    expect(own).toContain("看看我的车");
    expect(own).toContain("预览不等于公开");
    expect(html).toContain("来装扮一下我的车");
    expect(html).toContain("也来看看大家的车");
    expect(html).toContain("为我的车预览与应用车衣");
    expect(renderPhone("cards", state)).toContain('aria-label="返回装扮爱车"');
    expect(state.carVisibility).toBe("仅自己");
    expect(state.stickerPublic).toBe(false);
  });
  it("已有报名仍可浏览更多邀请，而个人事项有次级入口", () => {
    const state = { ...initialState(), registrations: ["music"] };
    const html = renderPhone("together", state);
    expect(html).toContain("我的活动");
    expect(html).toContain("找搭子");
    expect(html).toContain("我的准备");
  });
  it("文化页展示公开示例，不以本人私有草稿或成员锁卡填充", () => {
    const state = {
      ...initialState(),
      nickname: "PRIVATE_NAME",
      bio: "PRIVATE_BIO",
      carAlias: "PRIVATE_CAR",
    };
    const html = renderToStaticMarkup(
      <CultureExplore state={state} {...callbacks} />
    );
    expect(html).toContain("Chiikawa");
    expect(html).toContain("Hello Kitty");
    expect(html).toContain("车还小，不太懂事");
    expect(html).not.toContain("PRIVATE_NAME");
    expect(html).not.toContain("PRIVATE_BIO");
    expect(html).not.toContain("PRIVATE_CAR");
    expect(html).not.toContain(">青草地主题车<");
    expect(html).not.toContain("车辆卡暂不可见");
  });
  it("自己的主预览固定自己，权限测试只在高级折叠区", () => {
    const html = renderToStaticMarkup(
      <CardStudio state={initialState()} {...callbacks} />
    );
    expect(html.indexOf("我的爱车，今天这样。")).toBeLessThan(
      html.indexOf("高级 · 查看者与权限测试")
    );
    expect(html).toMatch(/<details[^>]*aria-label="高级查看者权限测试"/);
    expect(html).not.toMatch(
      /<details[^>]*aria-label="高级查看者权限测试"[^>]* open/
    );
    expect(html).toContain("车还小，不太懂事");
  });
  it("合卡和次级页返回后仍归属正确的主栏目", () => {
    const state = {
      ...initialState(),
      cardReturn: { page: "culture" as const },
    };
    expect(primaryPage("cardview", state)).toBe("culture");
    expect(getCardReturnTarget(state).page).toBe("culture");
    expect(primaryPage("cards", state)).toBe("culture");
    expect(primaryPage("help", state)).toBe("nearby");
    expect(primaryPage("detail", state)).toBe("together");
    expect(secondaryBackPage("detail", state, "together")).toBe("together");
    expect(secondaryBackPage("cards", state, "culture")).toBe("culture");
    expect(secondaryBackPage("credits", state, "culture")).toBe("culture");
    expect(secondaryBackPage("cards", state, "nearby")).toBe("nearby");
    expect(secondaryBackPage("help", state, "cards")).toBe("cards");
    expect(
      getCardReturnTarget({ ...state, cardReturn: { page: "together" } }).page
    ).toBe("together");
  });
});
