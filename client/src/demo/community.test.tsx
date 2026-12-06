import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement, ReactNode } from "react";
import {
  initialState,
  reducer,
  type Action,
  type DemoState,
  type Page,
} from "./model";
import { getResourceAvailability, type NearRequest } from "./nearby";
import { resourceCatalog } from "./resource-catalog";
import {
  getOwnContributionSummary,
  getPublicContributionSummary,
  initialCommunityState,
  reduceCommunityAction,
  type CommunityAction,
} from "./community";
import ContributionSummary from "./ContributionSummary";
import GratitudeDemo, {
  gratitudeActions,
  type GratitudeCommand,
} from "./GratitudeDemo";

// Match the existing finite component-event test style; no DOM or browser dependency.
const hooks = vi.hoisted(() => ({
  direct: false,
  values: [] as unknown[],
  cursor: 0,
}));
vi.mock("react", async importOriginal => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    useState: (initial: unknown) => {
      if (!hooks.direct) return react.useState(initial);
      const slot = hooks.cursor++;
      if (!(slot in hooks.values))
        hooks.values[slot] =
          typeof initial === "function" ? initial() : initial;
      return [
        hooks.values[slot],
        (next: unknown) => {
          hooks.values[slot] =
            typeof next === "function" ? next(hooks.values[slot]) : next;
        },
      ];
    },
    useId: () => (hooks.direct ? "community-test" : react.useId()),
    useRef: (initial: unknown) =>
      hooks.direct ? { current: initial } : react.useRef(initial),
  };
});
beforeEach(() => {
  hooks.direct = false;
  hooks.values = [];
  hooks.cursor = 0;
});
const callbacks = {
  dispatch: (_action: Action) => {},
  notify: (_text: string) => {},
  setPhonePage: (_page: Page) => {},
};
const apply = (state: DemoState, command: GratitudeCommand) =>
  gratitudeActions(state, command).reduce(reducer, state);
const pump = resourceCatalog.find(item => item.id === "camp-host-pump")!;
const submit = (state = initialState(), resourceId = pump.id) =>
  apply(state, { type: "request", resourceId });
const progress = (
  state: DemoState,
  status: "accepted" | "ready" | "resolved",
  actor = status === "resolved" ? "self" : "camp-host"
) =>
  reducer(
    { ...state, inboxAs: actor },
    { type: "near-progress", id: state.nearRequests.at(-1)!.id, status, actor }
  );
const handoff = (base = initialState(), resourceId = pump.id) =>
  progress(
    progress(progress(submit(base, resourceId), "accepted"), "ready"),
    "resolved"
  );
const returned = (base = handoff()) => {
  const id = base.nearRequests.at(-1)!.id;
  let state = apply(
    { ...base, inboxAs: "self" },
    { type: "return", requestId: id, stage: "return-declared" }
  );
  state = apply(state, { type: "role", actor: "camp-host", requestId: id });
  state = apply(state, { type: "return", requestId: id, stage: "returned" });
  return apply(state, { type: "role", actor: "self" });
};
const thank = (state: DemoState, giftCredit = false) =>
  reduceCommunityAction(state, {
    type: "community-thank",
    requestId: state.nearRequests.at(-1)!.id,
    actor: "self",
    text: "谢谢借出气泵，并认真核对气嘴。",
    giftCredit,
  });
const publish = (state: DemoState) =>
  reducer(
    { ...state, inboxAs: "camp-host" },
    {
      type: "community-publish",
      actor: "camp-host",
      visible: true,
      consent: true,
    }
  );
const summary = (state: DemoState) =>
  getPublicContributionSummary(state, "camp-host");

describe("社区贡献与自愿事后感谢 · 定点", () => {
  it("初态无履历；余额、原near-gift、兑换与消费数据都不造贡献", () => {
    let state = initialState();
    expect(state.community).toEqual(initialCommunityState());
    expect(getOwnContributionSummary(state)?.handoffs).toBe(0);
    state = reducer(state, {
      type: "near-gift",
      target: "camp-host",
      id: "gift",
      reason: "配色好看",
    });
    state = reducer(state, { type: "redeem" });
    state = {
      ...state,
      commerce: {
        ...state.commerce,
        orders: [{ id: "purchase-not-a-helping-record" }],
      },
    } as unknown as DemoState;
    expect(state.community).toEqual(initialCommunityState());
    expect(summary(state)).toBeNull();
    expect(getOwnContributionSummary(state)).toMatchObject({
      handoffs: 0,
      returns: 0,
      resolved: 0,
      thanks: 0,
    });
  });

  it("pending、拒绝、医疗、伪目录/伪id和不明actor不能造感谢", () => {
    const pending = submit();
    expect(thank(pending)).toBe(pending);
    const declined = reducer(
      { ...pending, inboxAs: "camp-host" },
      {
        type: "near-progress",
        id: "near-1",
        actor: "camp-host",
        status: "declined",
      }
    );
    expect(thank({ ...declined, inboxAs: "self" }).community.thanks).toEqual(
      []
    );
    const valid = handoff();
    for (const replacement of [
      { resourceId: "camp-host-aed", resourceStock: 1 },
      { resourceId: "camp-host-oximeter", resourceStock: 2 },
      { resourceId: "camp-host-made-up-tool" },
      { id: "made-up-request" },
      { sender: "stranger" },
      { target: "unknown" },
      { loanState: undefined },
    ] as Partial<NearRequest>[]) {
      const fake = {
        ...valid,
        nearRequests: [{ ...valid.nearRequests[0], ...replacement }],
      };
      expect(thank(fake)).toBe(fake);
    }
    const unknown = { ...valid, inboxAs: "unknown" };
    expect(
      reduceCommunityAction(unknown, {
        type: "community-publish",
        actor: "unknown",
        visible: true,
        consent: true,
      })
    ).toBe(unknown);
    expect(
      reduceCommunityAction(unknown, {
        type: "community-thank",
        actor: "unknown",
        requestId: "near-1",
        text: "谢谢",
      })
    ).toBe(unknown);
  });

  it("文字感谢免费且只由本人发送；giftCredit显式选择后只扣一次并给正确提供者", () => {
    const state = handoff();
    const provider = { ...state, inboxAs: "camp-host" };
    expect(thank(provider)).toBe(provider);
    const free = thank({ ...state, credits: 0 });
    expect(free.community.thanks).toHaveLength(1);
    expect(free.credits).toBe(0);
    expect(free.receivedCredits).toEqual({});
    expect(thank(free, true)).toBe(free);
    const paid = thank(state, true);
    expect(paid.credits).toBe(state.credits - 1);
    expect(paid.receivedCredits).toEqual({ "camp-host": 1 });
    expect(paid.creditGifts).toEqual(state.creditGifts);
    expect(thank(paid, true)).toBe(paid);
    expect(thank({ ...state, credits: 0 }, true).community.thanks).toEqual([]);
  });

  it("同一事项去重，同一对账号后续文字保留但不累加；不能反复赠点", () => {
    let state = returned(thank(handoff(), true));
    state = handoff(state, "camp-host-jumpstarter");
    const attempted = thank(state, true);
    expect(attempted).toBe(state);
    state = thank(state, false);
    expect(state.community.thanks).toHaveLength(2);
    expect(state.community.thanks.map(record => record.counted)).toEqual([
      true,
      false,
    ]);
    expect(state.credits).toBe(7);
    expect(summary(publish(state))).toMatchObject({
      handoffs: 2,
      thanks: 1,
      resolved: 0,
    });
  });

  it("交付、归还与问题结果分开；归还声明不是归还确认", () => {
    let state = handoff();
    expect(state.nearRequests[0]).toMatchObject({
      status: "resolved",
      loanState: "out",
      problemResult: "unknown",
    });
    expect(summary(publish(state))).toMatchObject({
      handoffs: 1,
      resolved: 0,
      thanks: 0,
    });
    expect(getOwnContributionSummary(state)?.returns).toBe(0);
    state = apply(state, {
      type: "return",
      requestId: "near-1",
      stage: "return-declared",
    });
    expect(getOwnContributionSummary(state)?.returns).toBe(0);
    state = returned({ ...handoff() });
    expect(getOwnContributionSummary(state)?.returns).toBe(1);
    expect(getResourceAvailability(state, pump.id, pump.quantity, true)).toBe(
      pump.quantity
    );
    state = apply(state, {
      type: "outcome",
      requestId: "near-1",
      result: "unresolved",
    });
    expect(summary(publish(state))?.resolved).toBe(0);
    state = apply(state, {
      type: "outcome",
      requestId: "near-1",
      result: "resolved",
    });
    expect(summary(publish(state))?.resolved).toBe(1);
    expect(state.nearRequests[0].loanState).toBe("returned");
  });

  it("公开同意必须角色匹配且显式；可撤下不删历史也不开放其他权限", () => {
    const state = thank(returned());
    const action: CommunityAction = {
      type: "community-publish",
      actor: "camp-host",
      visible: true,
      consent: true,
    };
    expect(reduceCommunityAction(state, action)).toBe(state);
    const provider = { ...state, inboxAs: "camp-host" };
    expect(reduceCommunityAction(provider, { ...action, consent: false })).toBe(
      provider
    );
    const published = reduceCommunityAction(provider, action);
    expect(summary(published)?.thanks).toBe(1);
    expect(published.profileVisibility).toBe(state.profileVisibility);
    expect(published.carVisibility).toBe(state.carVisibility);
    expect(published.resourceOptIn).toBe(state.resourceOptIn);
    const withdrawn = reduceCommunityAction(published, {
      ...action,
      visible: false,
    });
    expect(summary(withdrawn)).toBeNull();
    expect(withdrawn.community.thanks).toEqual(state.community.thanks);
    expect(withdrawn.nearRequests).toBe(state.nearRequests);
  });

  it("本人/成员权限独立；无授权不泄漏摘要、原文、位置或私有人卡", () => {
    let state = thank(returned());
    const original = state.nearRequests[0];
    state = {
      ...state,
      nickname: "私有真实姓名",
      bio: "私有个人信息",
      nearRequests: [
        {
          ...original,
          topic: "敏感地点和求助内容",
          messages: [{ author: "对方实名", text: "敏感消息内容" }],
        },
      ],
    };
    expect(
      renderToStaticMarkup(
        <ContributionSummary state={state} actor="camp-host" />
      )
    ).toBe("");
    state = publish(state);
    const html = renderToStaticMarkup(
      <ContributionSummary state={state} actor="camp-host" />
    );
    expect(html).toContain("谢谢你借出充气泵");
    for (const secret of [
      "私有真实姓名",
      "私有个人信息",
      "敏感地点和求助内容",
      "敏感消息内容",
      "对方实名",
      "认真核对气嘴",
    ])
      expect(html).not.toContain(secret);
    expect(getOwnContributionSummary(state, "self")).toBeNull();
    const selfPublished = reducer(
      { ...state, inboxAs: "self" },
      { type: "community-publish", actor: "self", visible: true, consent: true }
    );
    expect(getPublicContributionSummary(selfPublished, "self")).toBeNull();
    const members = {
      ...selfPublished,
      carVisibility: "本次活动成员",
      profileVisibility: "本次活动成员",
      selected: "camp",
      registrations: [],
    };
    expect(getPublicContributionSummary(members, "self", "members")).toBeNull();
    expect(
      getPublicContributionSummary(
        { ...members, registrations: ["camp"] },
        "self",
        "members"
      )?.returns
    ).toBe(1);
    expect(
      getPublicContributionSummary(
        { ...members, registrations: ["camp"] },
        "self",
        "nearby"
      )
    ).toBeNull();
    expect(
      renderToStaticMarkup(
        <ContributionSummary state={state} actor="self" audience="self" />
      )
    ).toBe("");
  });

  it("待核对与争议保留历史但退出确认统计，不改单独借还和其他事务", () => {
    let state = publish(thank(returned()));
    const records = state.nearRequests;
    const credits = state.credits;
    state = reducer(state, {
      type: "community-review",
      requestId: "near-1",
      actor: "camp-host",
      status: "pending",
      issue: "handoff",
    });
    expect(summary(state)).toMatchObject({
      handoffs: 0,
      thanks: 0,
      resolved: 0,
      pending: 1,
    });
    state = reducer(state, {
      type: "community-review",
      requestId: "near-1",
      actor: "camp-host",
      status: "disputed",
      issue: "return",
    });
    expect(summary(state)).toMatchObject({
      handoffs: 0,
      thanks: 0,
      pending: 0,
      disputed: 1,
    });
    expect(state.community.thanks).toHaveLength(1);
    expect(state.nearRequests).toBe(records);
    expect(state.credits).toBe(credits);
    expect(
      renderToStaticMarkup(
        <ContributionSummary state={state} actor="camp-host" />
      )
    ).toContain("这些记录不计入已确认贡献");
  });

  it("驾驶、未知、接管和待恢复均锁止，不放宽原始角色与绑定规则", () => {
    for (const override of [
      { vehicle: "driving" },
      { vehicle: "unknown" },
      { vehicle: "takeover" },
      { resumeNeeded: true },
    ] as Partial<DemoState>[]) {
      const state = { ...handoff(), ...override, bound: false };
      expect(thank(state)).toBe(state);
      expect(
        gratitudeActions(state, {
          type: "role",
          actor: "camp-host",
          requestId: "near-1",
        })
      ).toEqual([]);
      const html = renderToStaticMarkup(
        <GratitudeDemo state={state} {...callbacks} />
      );
      expect(html).toContain("安全驻车并主动恢复");
      expect(html).not.toContain("本人提交借用请求");
    }
  });
});

type NodeProps = {
  children?: ReactNode;
  onClick?: () => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
  onChange?: (event: { target: { value?: string; checked?: boolean } }) => void;
  type?: string;
  disabled?: boolean;
  [key: string]: unknown;
};
function nodes(node: ReactNode): ReactElement<NodeProps>[] {
  if (Array.isArray(node)) return node.flatMap(nodes);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as ReactElement<NodeProps>;
  return [element, ...nodes(element.props.children)];
}
function button(tree: ReactNode, label: string) {
  const found = nodes(tree).find(
    node => node.type === "button" && renderToStaticMarkup(node).includes(label)
  );
  expect(found, label).toBeDefined();
  return found!;
}

it("完整组件手动演练：目录请求→显式角色→交付→归还→文字/赠点→同意公开→同一camp详情", () => {
  hooks.direct = true;
  let state = initialState();
  const actions: Action[] = [];
  const pages: Page[] = [];
  const render = () => {
    hooks.cursor = 0;
    return GratitudeDemo({
      state,
      dispatch: action => {
        actions.push(action);
        state = reducer(state, action);
      },
      notify: () => {},
      setPhonePage: page => pages.push(page),
    });
  };
  const click = (label: string) => {
    const item = button(render(), label);
    expect(item.props.disabled).not.toBe(true);
    item.props.onClick!();
  };
  let tree = render();
  expect(button(tree, "本人提交借用请求")).toBeDefined();
  expect(actions).toEqual([]);
  click("本人提交借用请求");
  expect(state.nearRequests[0]).toMatchObject({
    resourceId: pump.id,
    status: "submitted",
    sender: "self",
  });
  expect(state.inboxAs).toBe("self");
  click("显式切到 camp-host 接收端演练");
  click("提供者演练：接受借用");
  click("提供者演练：适配与设备核对后确认可取");
  expect(state.nearRequests[0].status).toBe("ready");
  click("返回本人视角");
  click("本人核对并确认收到工具");
  expect(state.nearRequests[0].problemResult).toBe("unknown");
  click("本人发起归还声明");
  click("显式切到持有人，核对归还");
  click("提供者演练：当面核对并确认归还");
  expect(state.nearRequests[0].loanState).toBe("returned");
  click("返回本人视角");
  tree = render();
  nodes(tree).find(node => node.type === "textarea")!.props.onChange!({
    target: { value: "谢谢借我气泵，认真核对了气嘴。" },
  });
  tree = render();
  nodes(tree).find(
    node => node.type === "input" && node.props.type === "checkbox"
  )!.props.onChange!({ target: { checked: true } });
  tree = render();
  nodes(tree).find(node => node.type === "form")!.props.onSubmit!({
    preventDefault: () => {},
  });
  expect(state.community.thanks).toHaveLength(1);
  expect(state.credits).toBe(7);
  expect(renderToStaticMarkup(render())).toContain("事后感谢赠点流水");
  expect(renderToStaticMarkup(render())).toContain("阿岚 / camp-host（演练）");
  click("显式切到阿岚，决定是否展示摘要");
  tree = render();
  expect(button(tree, "提供者演练：同意展示摘要").props.disabled).toBe(true);
  nodes(tree).find(
    node => node.type === "input" && node.props.type === "checkbox"
  )!.props.onChange!({ target: { checked: true } });
  click("提供者演练：同意展示摘要");
  expect(state.community.published["camp-host"]).toBe(true);
  expect(summary(state)).toMatchObject({ handoffs: 1, resolved: 0, thanks: 1 });
  click("返回本人视角");
  click("本人打开原露营详情");
  expect(pages).toEqual(["detail"]);
  expect(state.selected).toBe("camp");
  expect(state.registrations).toEqual([]);
  expect(state.contact).toBe("none");
  expect(state.profileVisibility).toBe("仅自己");
  expect(state.carVisibility).toBe("仅自己");
  expect(state.resourceOptIn).toBe(false);
  expect(
    actions
      .filter(action => action.type === "patch")
      .every(action => !("nearRequests" in action.data))
  ).toBe(true);
  expect(actions.map(action => action.type)).toContain("near-return");
  expect(actions.map(action => action.type)).not.toContain("near-gift");
});
