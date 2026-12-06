import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import EncounterDemo, {
  appreciationTopics,
  encounterActions,
  encounterApplicationTopic,
  encounterCode,
  encounterRequestLabel,
  findEncounterRequest,
  parseEncounterCode,
  type EncounterCommand,
  type EncounterIntent,
} from "./EncounterDemo";
import Phone from "./Phone";
import ResourceHome from "./ResourceHome";
import { initialState, reducer, type DemoState } from "./model";
import { requestAllowed, requestStatusLabel } from "./nearby";
import CarActions from "./CarActions";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  setPhonePage: () => {},
  onView: () => {},
};
const apply = (
  state: DemoState,
  command: EncounterCommand,
  intent: EncounterIntent = "open"
) => encounterActions(state, command, intent).reduce(reducer, state);
const submitAppreciation = (state = initialState()) =>
  apply(state, { type: "submit", topic: appreciationTopics[0] });
const respond = (
  state: DemoState,
  topic: string,
  status: "accepted" | "declined"
) => {
  const request = findEncounterRequest(state, topic)!;
  const receiver = apply(state, { type: "receiver", id: request.id });
  return apply(receiver, { type: "respond", id: request.id, status });
};
const readyApplication = () => {
  let state = submitAppreciation();
  state = respond(state, appreciationTopics[0], "accepted");
  state = apply(state, { type: "self" });
  state = apply(state, { type: "close-topic", id: state.nearRequests[0].id });
  return apply(state, { type: "submit", topic: encounterApplicationTopic });
};
const confirmedApplication = () => {
  let state = readyApplication();
  state = respond(state, encounterApplicationTopic, "accepted");
  return apply(state, { type: "self" });
};
const permissions = (state: DemoState) => ({
  contact: state.contact,
  reinvite: state.reinvite,
  profileVisibility: state.profileVisibility,
  carVisibility: state.carVisibility,
  discoverable: state.discoverable,
  locationPublic: state.locationPublic,
  toolsOptIn: state.toolsOptIn,
  resourceOptIn: state.resourceOptIn,
  credits: state.credits,
  likedCars: state.likedCars,
});

describe("完整相遇 · 仅定向SSR与纯流程", () => {
  it("资源优先入口和Phone次级路由保留三个真实主栏目", () => {
    const resource = renderToStaticMarkup(
      <ResourceHome state={initialState()} {...callbacks} />
    );
    expect(resource).toContain("演一次完整相遇");
    expect(resource.indexOf("需要什么？")).toBeLessThan(
      resource.indexOf("演一次完整相遇")
    );
    expect(resource).toContain("AED 快速查询");
    expect(resource).toContain("联系提供者");
    const phone = renderToStaticMarkup(
      <Phone state={initialState()} phonePage="encounter" {...callbacks} />
    );
    expect(phone).toContain('aria-label="返回实际帮助"');
    const nav =
      phone.match(/<nav class="phone-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    expect(nav.match(/<button/g)).toHaveLength(3);
    for (const text of ["实际帮助", "一起出去玩", "文化表达"])
      expect(nav).toContain(text);
  });

  it("只识别当前可见的精确白名单示例，不访问URL或推定所有权", () => {
    const state = initialState();
    expect(parseEncounterCode(state, encounterCode)).toBe("camp-host");
    expect(
      parseEncounterCode({ ...state, place: "上海市" }, ` ${encounterCode} `)
    ).toBe("camp-host");
    expect(
      parseEncounterCode({ ...state, place: "另一城市" }, encounterCode)
    ).toBeNull();
    for (const input of [
      "https://zaichang.example/card/camp-host",
      "javascript:alert(1)",
      "zaichang:move:camp-host",
      "zaichang:card:self",
      "zaichang:card:family-host",
      `${encounterCode}?owner=1`,
    ])
      expect(parseEncounterCode(state, input)).toBeNull();
    const html = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(html).toContain("不证明所有权");
    expect(html).toContain("不打开相机");
    expect(html).not.toContain("取景框");
    expect(html).not.toContain("演练：明确接受");
  });

  it("选择不提交，显式提交只有submitted且重复点击复用原记录", () => {
    const state = initialState();
    expect(state.nearRequests).toEqual([]);
    const submitted = submitAppreciation(state);
    expect(submitted.nearRequests).toHaveLength(1);
    expect(submitted.nearRequests[0]).toMatchObject({
      target: "camp-host",
      sender: "self",
      kind: "chat",
      topic: "配色很好看",
      status: "submitted",
      messages: [],
    });
    expect(submitAppreciation(submitted)).toBe(submitted);
    expect(
      apply(submitted, { type: "submit", topic: appreciationTopics[1] })
    ).toBe(submitted);
    expect(submitted.registrations).toEqual([]);
    expect(permissions(submitted)).toEqual(permissions(state));
  });

  it("必须先切换真实receiver权限，接收端才显示接受/拒绝，不能自动回应", () => {
    const state = submitAppreciation();
    const request = state.nearRequests[0];
    expect(
      apply(state, { type: "respond", id: request.id, status: "accepted" })
    ).toBe(state);
    expect(
      reducer(state, {
        type: "near-progress",
        id: request.id,
        actor: "camp-host",
        status: "accepted",
      })
    ).toBe(state);
    const ownHtml = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(ownHtml).toContain("欢迎问问这张贴膜");
    expect(ownHtml).toContain("显式切换到 camp-host 接收端演练");
    expect(ownHtml).not.toContain("演练：明确接受");
    const receiver = apply(state, { type: "receiver", id: request.id });
    expect(receiver.inboxAs).toBe("camp-host");
    const receiverHtml = renderToStaticMarkup(
      <EncounterDemo state={receiver} {...callbacks} />
    );
    expect(receiverHtml).toContain("演练：明确接受");
    expect(receiverHtml).toContain("演练：暂不接受");
    expect(receiverHtml).toContain("返回本人视角后再继续");
    const accepted = apply(receiver, {
      type: "respond",
      id: request.id,
      status: "accepted",
    });
    expect(accepted.nearRequests[0].status).toBe("accepted");
    expect(accepted.nearRequests[0].messages).toEqual([]);
    expect(
      apply(accepted, { type: "respond", id: request.id, status: "declined" })
    ).toBe(accepted);
  });

  it("贴膜请求明确关闭后才能提交另一条同行申请，不擅改聊天backend", () => {
    let state = submitAppreciation();
    state = respond(state, appreciationTopics[0], "accepted");
    state = apply(state, { type: "self" });
    expect(
      apply(state, { type: "submit", topic: encounterApplicationTopic })
    ).toBe(state);
    state = apply(state, { type: "close-topic", id: state.nearRequests[0].id });
    expect(state.nearRequests[0].status).toBe("resolved");
    const closed = state;
    expect(
      apply(closed, { type: "close-topic", id: closed.nearRequests[0].id })
    ).toBe(closed);
    state = apply(state, { type: "submit", topic: encounterApplicationTopic });
    expect(state.nearRequests).toHaveLength(2);
    expect(state.nearRequests[1]).toMatchObject({
      target: "camp-host",
      sender: "self",
      kind: "chat",
      topic: encounterApplicationTopic,
      status: "submitted",
    });
    expect(state.nearRequests[1].id).not.toBe(state.nearRequests[0].id);
    expect(state.registrations).toEqual([]);
    expect(
      apply(state, { type: "submit", topic: encounterApplicationTopic })
    ).toBe(state);
  });

  it("发起人接受仍不报名，回本人且明确同意后才join，重复确认幂等", () => {
    let state = readyApplication();
    expect(apply(state, { type: "join", consent: true })).toBe(state);
    state = respond(state, encounterApplicationTopic, "accepted");
    expect(state.registrations).toEqual([]);
    expect(apply(state, { type: "join", consent: true })).toBe(state);
    state = apply(state, { type: "self" });
    const html = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(html).toContain("上海市公共活动示例");
    expect(html).toContain("上海市 · 公共露台");
    expect(html).toContain("接受申请 ≠ 已报名");
    expect(html).toContain("本人确认参加 · 1 人");
    expect(apply(state, { type: "join", consent: false })).toBe(state);
    const joined = apply(state, { type: "join", consent: true });
    expect(joined.registrations).toEqual(["camp"]);
    expect(joined.partySizes.camp).toBe(1);
    expect(apply(joined, { type: "join", consent: true })).toBe(joined);
    expect(permissions(joined)).toEqual(permissions(initialState()));
  });

  it("明确拒绝不报名或强迫加好友，关闭后仍保留同一记录", () => {
    let state = readyApplication();
    state = respond(state, encounterApplicationTopic, "declined");
    state = apply(state, { type: "self" });
    const request = findEncounterRequest(state, encounterApplicationTopic)!;
    expect(encounterRequestLabel(request)).toContain("不催促");
    expect(apply(state, { type: "join", consent: true })).toBe(state);
    expect(
      apply(state, { type: "submit", topic: encounterApplicationTopic })
    ).toBe(state);
    const html = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(html).toContain("尊重拒绝，到这里就好");
    expect(html).not.toContain("本人确认参加 · 1 人");
    expect(state.registrations).toEqual([]);
    expect(state.contact).toBe("none");
  });
  it("关闭欣赏话题后，通用车卡不将聊天结束说成挪车解决", () => {
    let state = submitAppreciation();
    state = respond(state, appreciationTopics[0], "accepted");
    state = apply(state, { type: "self" });
    state = apply(state, { type: "close-topic", id: state.nearRequests[0].id });
    const request = state.nearRequests[0];
    expect(requestStatusLabel(request)).toBe("本次话题已关闭");
    expect(requestStatusLabel({ ...request, kind: "move" })).toBe(
      "请求者已核实解决"
    );
    expect(requestStatusLabel({ ...request, kind: "resource" })).toBe(
      "请求者已确认收到资源"
    );
    const html = renderToStaticMarkup(
      <CarActions cardId="camp-host" state={state} {...callbacks} />
    );
    expect(html).toContain("本次话题已关闭");
    expect(html).toContain("本次临时话题已关闭，不代表加好友");
    expect(html).not.toContain("通路恢复");
    expect(html).not.toContain("请求者已核实解决");
  });

  it("关闭或模拟到期只守此演示，不关闭独立资源/挪车，已有话题仍可结束", () => {
    const state = initialState();
    for (const intent of ["closed", "expired"] as const) {
      expect(
        encounterActions(
          state,
          { type: "submit", topic: appreciationTopics[0] },
          intent
        )
      ).toEqual([]);
      expect(requestAllowed(state, "camp-host", "move")).toBe(true);
      expect(requestAllowed(state, "camp-host", "resource")).toBe(true);
      const submitted = submitAppreciation(state);
      const closed = apply(
        submitted,
        { type: "close-topic", id: submitted.nearRequests[0].id },
        intent
      );
      expect(closed.nearRequests[0].status).toBe("resolved");
      expect(permissions(closed)).toEqual(permissions(state));
      expect(
        apply(confirmedApplication(), { type: "join", consent: true }, intent)
          .registrations
      ).toEqual([]);
    }
  });

  it("驾驶/未知/接管/待恢复阻止操作，离车访客可提交但接收端仍驻车锁止", () => {
    for (const vehicle of [
      "driving",
      "unknown",
      "takeover",
      "parked",
    ] as const) {
      const state = {
        ...initialState(),
        vehicle,
        bound: true,
        resumeNeeded: true,
      };
      expect(parseEncounterCode(state, encounterCode)).toBeNull();
      expect(
        encounterActions(state, {
          type: "submit",
          topic: appreciationTopics[0],
        })
      ).toEqual([]);
      const html = renderToStaticMarkup(
        <EncounterDemo state={state} {...callbacks} />
      );
      expect(html).toContain("先专注路上");
      expect(html).not.toContain("本人确认提交");
    }
    const visitor: DemoState = {
      ...initialState(),
      bound: false,
      vehicle: "driving",
      resumeNeeded: true,
    };
    const submitted = submitAppreciation(visitor);
    expect(submitted.nearRequests).toHaveLength(1);
    expect(
      encounterActions(submitted, {
        type: "receiver",
        id: submitted.nearRequests[0].id,
      })
    ).toEqual([]);
    const receiver = { ...submitted, inboxAs: "camp-host" };
    expect(
      encounterActions(receiver, {
        type: "respond",
        id: receiver.nearRequests[0].id,
        status: "accepted",
      })
    ).toEqual([]);
    expect(apply(receiver, { type: "self" }).inboxAs).toBe("self");
    const bound = {
      ...confirmedApplication(),
      bound: true,
      vehicle: "driving" as const,
    };
    expect(encounterActions(bound, { type: "join", consent: true })).toEqual(
      []
    );
    expect(encounterActions(bound, { type: "finish" })).toEqual([]);
  });

  it("结束/取消复用报名状态且保留contact和所有公开许可，原请求可重看", () => {
    let state = confirmedApplication();
    state = { ...state, selected: "camp", contact: "pending", reinvite: true };
    const expected = permissions(state);
    state = apply(state, { type: "join", consent: true });
    state = apply(state, { type: "finish" });
    expect(state.ended).toEqual(["camp"]);
    expect(state.registrations).toEqual(["camp"]);
    expect(findEncounterRequest(state, encounterApplicationTopic)?.status).toBe(
      "resolved"
    );
    expect(permissions(state)).toEqual(expected);
    expect(apply(state, { type: "finish" })).toBe(state);
    const html = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(html).toContain("到这里就好，也是完整的相遇");
    expect(html).toContain("重看公开合卡");
    state = apply(state, { type: "leave" });
    expect(state.registrations).toEqual([]);
    expect(permissions(state)).toEqual(expected);
    expect(state.nearRequests).toHaveLength(2);
    expect(apply(state, { type: "leave" })).toBe(state);
  });

  it("容量/原场次/记录身份守卫有效，不关闭其他车辆或他人的请求", () => {
    const state = confirmedApplication();
    const preexisting = { ...initialState(), registrations: ["camp"] };
    expect(apply(preexisting, { type: "finish" })).toBe(preexisting);
    expect(
      apply({ ...state, ended: ["camp"] }, { type: "join", consent: true })
        .registrations
    ).toEqual([]);
    const full = {
      ...state,
      createdActivities: [
        {
          id: "camp",
          title: "已满样例",
          subtitle: "",
          topic: "露营",
          time: "周六",
          duration: "60分钟",
          place: "上海市",
          host: "样例",
          image: "",
          color: "",
          icon: "tent",
          condition: "不生火",
          capacity: 2,
          members: 2,
        },
      ],
    };
    expect(apply(full, { type: "join", consent: true })).toBe(full);
    const foreign: DemoState = {
      ...state,
      nearRequests: [
        { ...state.nearRequests[0], id: "foreign", sender: "guest" },
      ],
    };
    expect(apply(foreign, { type: "close-topic", id: "foreign" })).toBe(
      foreign
    );
    const otherCar: DemoState = {
      ...state,
      nearRequests: [
        { ...state.nearRequests[1], id: "other-car", target: "family-host" },
      ],
    };
    expect(apply(otherCar, { type: "close-topic", id: "other-car" })).toBe(
      otherCar
    );
    expect(apply(otherCar, { type: "finish" })).toBe(otherCar);
    expect(
      apply(state, { type: "respond", id: "invented", status: "accepted" })
    ).toBe(state);
    expect(
      apply({ ...state, place: "另一城市" }, { type: "join", consent: true })
        .registrations
    ).toEqual([]);
  });

  it("私有昵称/简介/手机号不进入SSR或事务，单车合卡仍尊重原公开权限", () => {
    let state: DemoState = {
      ...initialState(),
      nickname: "PRIVATE_NAME_13812345678",
      bio: "PRIVATE_BIO",
      carAlias: "PRIVATE_CAR",
      profileVisibility: "仅自己",
    };
    state = submitAppreciation(state);
    const html = renderToStaticMarkup(
      <EncounterDemo state={state} {...callbacks} />
    );
    expect(html).toContain("本次参与者");
    for (const secret of [
      "PRIVATE_NAME",
      "13812345678",
      "PRIVATE_BIO",
      "PRIVATE_CAR",
    ])
      expect(html).not.toContain(secret);
    expect(JSON.stringify(state.nearRequests)).not.toContain("PRIVATE_NAME");
    expect(state.profileVisibility).toBe("仅自己");
    expect(state.carVisibility).toBe("仅自己");
  });
});
