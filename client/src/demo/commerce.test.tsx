import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement, ReactNode } from "react";
import {
  activities,
  initialState,
  reducer,
  type Action,
  type DemoState,
} from "./model";
import { skins } from "./cards";
import WrapGallery, { createSkinApplication } from "./WrapGallery";
import WrapShop, {
  ActivityServicePanel,
  DigitalThemePanel,
  OfflineThemePanel,
} from "./WrapShop";
import {
  canApplyDigitalTheme,
  commerceCatalog,
  commerceThemes,
  formatCents,
  hasDigitalRight,
  offlinePlans,
  offlineSlots,
  reduceCommerceAction,
  type CommerceAction,
} from "./commerce";

// Finite component event tests use actual React element handlers, no DOM/browser.
const hooks = vi.hoisted(() => ({
  direct: false,
  values: [] as unknown[],
  cursor: 0,
}));
vi.mock("react", async original => {
  const react = await original<typeof import("react")>();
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
    useId: () => (hooks.direct ? "commerce-test" : react.useId()),
    useEffect: (...args: Parameters<typeof react.useEffect>) => {
      if (!hooks.direct) react.useEffect(...args);
    },
  };
});
beforeEach(() => {
  hooks.direct = false;
  hooks.values = [];
  hooks.cursor = 0;
});
const callbacks = { dispatch: vi.fn(), notify: vi.fn(), setPhonePage: vi.fn() };
const blueWrap = commerceCatalog.find(
  product => product.themeId === "蓝焰竞速" && product.kind === "wrap"
)!;
const buy = (
  state = initialState(),
  product = blueWrap,
  consent = true,
  priceCents = product.priceCents
) =>
  reducer(state, {
    type: "commerce-purchase",
    productId: product.id,
    priceCents,
    consent,
  });
const offlineAction: CommerceAction = {
  type: "commerce-offline-request",
  themeId: "蓝焰竞速",
  planId: offlinePlans[0].id,
  vehicleModel: "紧凑型 SUV",
  preferredTime: offlineSlots[0],
  consent: true,
};
const serviceAction: CommerceAction = {
  type: "commerce-service-request",
  activityId: "christmas",
  priceCents: 4900,
  consent: true,
};
const unrelated = (state: DemoState, original: DemoState) => ({
  ...state,
  commerce: original.commerce,
});

type NodeProps = {
  children?: ReactNode;
  onClick?: () => void;
  onChange?: (event: { target: { checked: boolean; value: string } }) => void;
  type?: string;
  disabled?: boolean;
  [key: string]: unknown;
};
function nodes(tree: ReactNode): ReactElement<NodeProps>[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== "object" || !("props" in tree)) return [];
  const element = tree as ReactElement<NodeProps>;
  return [element, ...nodes(element.props.children)];
}
function button(tree: ReactNode, text: string) {
  const element = nodes(tree).find(
    node => node.type === "button" && renderToStaticMarkup(node).includes(text)
  );
  expect(element, text).toBeDefined();
  return element!;
}
function mount(factory: () => ReactNode) {
  hooks.direct = true;
  hooks.values = [];
  return () => {
    hooks.cursor = 0;
    return factory();
  };
}
function checkConsent(tree: ReactNode) {
  const element = nodes(tree).find(
    node => node.type === "input" && node.props.type === "checkbox"
  )!;
  element.props.onChange!({ target: { checked: true, value: "" } });
}

describe("商业演练 · 纯状态机守卫", () => {
  it("初始选蓝焰竞速，可信目录只含3款非角色候选与整数分金额，格式无浮点误差", () => {
    const state = initialState();
    expect(state.commerce.selectedTheme).toBe("蓝焰竞速");
    expect(state.commerce.orders).toEqual([]);
    expect(state.commerce.entitlements).toEqual([]);
    expect(commerceCatalog).toHaveLength(9);
    expect(new Set(commerceCatalog.map(item => item.themeId))).toEqual(
      new Set(commerceThemes)
    );
    expect(new Set(commerceCatalog.map(item => item.priceCents))).toEqual(
      new Set([990, 2900, 5900])
    );
    expect(
      commerceCatalog.every(item => Number.isSafeInteger(item.priceCents))
    ).toBe(true);
    expect([990, 2900, 5900, 1, 101].map(formatCents)).toEqual([
      "9.9",
      "29",
      "59",
      "0.01",
      "1.01",
    ]);
    expect(formatCents(9.9)).toBe("—");
    const next = reducer(state, {
      type: "commerce-select",
      themeId: "像素玩家",
    });
    expect(next.commerce.selectedTheme).toBe("像素玩家");
    expect(unrelated(next, state)).toEqual(state);
    expect(reducer(state, { type: "commerce-select", themeId: "不存在" })).toBe(
      state
    );
  });

  it("模拟购买只创建可信订单和相应权益，不自动应用、不扣credits或改隐私/请求/报名", () => {
    const state = {
      ...initialState(),
      credits: 0,
      registrations: ["music"],
      nickname: "PRIVATE",
      discoverable: false,
    };
    const next = buy(state);
    expect(next.commerce.orders).toHaveLength(1);
    expect(next.commerce.orders[0]).toMatchObject({
      productId: blueWrap.id,
      priceCents: 2900,
      status: "simulated",
      rights: ["wrap"],
    });
    expect(next.commerce.entitlements).toEqual(["蓝焰竞速:wrap"]);
    expect(next.skin).toBe(state.skin);
    expect(next.credits).toBe(0);
    expect(unrelated(next, state)).toEqual(state);
    expect(createSkinApplication(state, blueWrap.themeId)).toBeNull();
    const action = createSkinApplication(next, blueWrap.themeId)!;
    expect(action).toEqual({ type: "patch", data: { skin: "蓝焰竞速" } });
    const applied = reducer(next, action);
    expect({ ...applied, skin: next.skin }).toEqual(next);
    expect(hasDigitalRight(next, "薄荷海游", "wrap")).toBe(false);
  });

  it("拒绝不明产品、伪金额、未勾选以及重复或重叠权益购买", () => {
    const state = initialState();
    expect(buy(state, blueWrap, false)).toBe(state);
    for (const price of [0, 29, 2899, 2900.5, NaN])
      expect(buy(state, blueWrap, true, price)).toBe(state);
    expect(
      reducer(state, {
        type: "commerce-purchase",
        productId: "fake-kitty",
        priceCents: 2900,
        consent: true,
      })
    ).toBe(state);
    const purchased = buy(state);
    expect(buy(purchased)).toBe(purchased);
    const bundle = commerceCatalog.find(
      item => item.themeId === blueWrap.themeId && item.kind === "bundle"
    )!;
    expect(buy(purchased, bundle)).toBe(purchased);
    const bundleState = buy(state, bundle);
    expect(bundleState.commerce.entitlements).toEqual([
      "蓝焰竞速:wrap",
      "蓝焰竞速:stickers",
    ]);
    expect(buy(bundleState)).toBe(bundleState);
    const stickers = commerceCatalog.find(
      item => item.themeId === blueWrap.themeId && item.kind === "stickers"
    )!;
    expect(buy(bundleState, stickers)).toBe(bundleState);
    expect(buy(purchased, stickers).commerce.orders).toHaveLength(2);
  });

  it("三款免费基础和角色概念保留应用，角色从不进入收费或线下制作目录", () => {
    const state = initialState();
    for (const themeId of [
      "海岸线",
      "落日信号",
      "青草地",
      "Hello Kitty蝴蝶结",
      "黄萌怪兽",
      "莓莓熊派对",
      "漫樱霓光",
      "紫电星使",
      "黑白漫画",
    ]) {
      expect(canApplyDigitalTheme(state, themeId)).toBe(true);
      expect(createSkinApplication(state, themeId)).toEqual({
        type: "patch",
        data: { skin: themeId },
      });
      expect(
        reducer(state, {
          ...offlineAction,
          type: "commerce-offline-request",
          themeId,
        })
      ).toBe(state);
      expect(commerceCatalog.some(product => product.themeId === themeId)).toBe(
        false
      );
    }
    expect(canApplyDigitalTheme(state, state.skin)).toBe(true);
    const html = renderToStaticMarkup(
      <DigitalThemePanel
        state={state}
        {...callbacks}
        themeId="Hello Kitty蝴蝶结"
        previewed
      />
    );
    expect(html).not.toContain("模拟购买");
  });

  it("原创风格车贴包不解锁车衣，显式应用短句只改内容不开放车贴许可", () => {
    const original = initialState();
    const stickers = commerceCatalog.find(item => item.kind === "stickers")!;
    expect(
      reducer(original, {
        type: "commerce-apply-sticker",
        productId: stickers.id,
      })
    ).toBe(original);
    const state = buy(original, stickers);
    expect(canApplyDigitalTheme(state, stickers.themeId)).toBe(false);
    const next = reducer(state, {
      type: "commerce-apply-sticker",
      productId: stickers.id,
    });
    expect(next.drivingSticker).toBe(stickers.stickerText);
    expect({ ...next, drivingSticker: state.drivingSticker }).toEqual(state);
    expect(next.stickerPublic).toBe(false);
  });

  it("线下意向无需先买数字版，明确车型/时间/同意后可查看与取消，不自动确认", () => {
    const state = initialState();
    for (const patch of [
      { consent: false },
      { vehicleModel: "未知车型" },
      { preferredTime: "明天" },
      { planId: "fake-store" },
    ])
      expect(
        reducer(state, { ...offlineAction, ...patch } as CommerceAction)
      ).toBe(state);
    const next = reducer(state, offlineAction);
    expect(next.commerce.orders).toEqual([]);
    expect(next.commerce.offlineRequests).toHaveLength(1);
    expect(next.commerce.offlineRequests[0]).toMatchObject({
      themeId: "蓝焰竞速",
      status: "requested",
      vehicleModel: "紧凑型 SUV",
      preferredTime: offlineSlots[0],
      referenceCents: 130000,
    });
    expect(reducer(next, offlineAction)).toBe(next);
    expect(unrelated(next, state)).toEqual(state);
    const cancelled = reducer(next, {
      type: "commerce-offline-cancel",
      id: next.commerce.offlineRequests[0].id,
    });
    expect(cancelled.commerce.offlineRequests[0].status).toBe("cancelled");
    expect(cancelled.commerce.orders).toEqual([]);
    expect(unrelated(cancelled, state)).toEqual(state);
    expect(
      reducer(cancelled, {
        type: "commerce-offline-cancel",
        id: cancelled.commerce.offlineRequests[0].id,
      })
    ).toBe(cancelled);
  });

  it("圣诞49元1人服务意向与报名独立，可取消；免费感谢不创建收费事项", () => {
    const state = { ...initialState(), registrations: ["christmas"] };
    for (const patch of [
      { consent: false },
      { activityId: "thanksgiving" },
      { priceCents: 49 },
    ])
      expect(
        reducer(state, { ...serviceAction, ...patch } as CommerceAction)
      ).toBe(state);
    const next = reducer(state, serviceAction);
    expect(next.commerce.serviceIntents[0]).toMatchObject({
      activityId: "christmas",
      persons: 1,
      priceCents: 4900,
      status: "requested",
    });
    expect(reducer(next, serviceAction)).toBe(next);
    expect(unrelated(next, state)).toEqual(state);
    const cancelled = reducer(next, {
      type: "commerce-service-cancel",
      id: next.commerce.serviceIntents[0].id,
    });
    expect(cancelled.commerce.serviceIntents[0].status).toBe("cancelled");
    expect(cancelled.registrations).toEqual(["christmas"]);
    expect(unrelated(cancelled, state)).toEqual(state);
  });

  it("驾驶、未知、接管及驻车待恢复均锁止所有商业动作，含未绑定访客", () => {
    const purchased = reducer(reducer(buy(), offlineAction), serviceAction);
    const sticker = commerceCatalog.find(item => item.kind === "stickers")!;
    const actions: CommerceAction[] = [
      {
        type: "commerce-purchase",
        productId: sticker.id,
        priceCents: sticker.priceCents,
        consent: true,
      },
      { type: "commerce-select", themeId: "像素玩家" },
      { type: "commerce-apply-sticker", productId: sticker.id },
      offlineAction,
      serviceAction,
      {
        type: "commerce-offline-cancel",
        id: purchased.commerce.offlineRequests[0].id,
      },
      {
        type: "commerce-service-cancel",
        id: purchased.commerce.serviceIntents[0].id,
      },
    ];
    for (const vehicle of [
      "driving",
      "unknown",
      "takeover",
      "parked",
    ] as const) {
      const state = { ...purchased, vehicle, resumeNeeded: true, bound: false };
      for (const action of actions)
        expect(reduceCommerceAction(state, action)).toBe(state);
      expect(createSkinApplication(state, "海岸线")).toBeNull();
      expect(canApplyDigitalTheme(state, "蓝焰竞速")).toBe(false);
    }
  });
});

describe("商业演练 · SSR与组件事件", () => {
  it("商城明示演练/授权边界、三款主题与13款返回，感谢免费而其他活动不插服务", () => {
    const state = initialState();
    const html = renderToStaticMarkup(
      <WrapShop state={state} {...callbacks} />
    );
    for (const text of [
      "免费试穿蓝焰竞速",
      "不真实付款",
      "无商业授权承诺",
      "上海虚构方案",
      "徐汇局部图案方案",
      "浦东全车风格方案",
      "参考",
      "售后责任",
      "车型",
      "全部13款",
    ]) {
      expect(html).toContain(text);
    }
    const thanksgiving = activities.find(item => item.id === "thanksgiving")!;
    const free = renderToStaticMarkup(
      <ActivityServicePanel
        state={state}
        {...callbacks}
        activity={thanksgiving}
      />
    );
    expect(free).toContain("免费");
    expect(free).not.toContain("记录服务意向");
    expect(
      renderToStaticMarkup(
        <ActivityServicePanel
          state={state}
          {...callbacks}
          activity={activities[0]}
        />
      )
    ).toBe("");
    expect(skins).toHaveLength(13);
  });

  it("实际商品组件事件：免费试穿→详情→同意→购买→明确应用，不自动变更车衣", () => {
    let state = initialState();
    const original = state;
    const dispatch = (action: Action) => {
      state = reducer(state, action);
    };
    const notify = vi.fn();
    const render = mount(() =>
      DigitalThemePanel({ state, dispatch, notify, themeId: "蓝焰竞速" })
    );
    button(render(), "免费试穿蓝焰竞速").props.onClick!();
    expect(state).toBe(original);
    button(render(), "查看商品详情与数字权益").props.onClick!();
    const details = renderToStaticMarkup(render());
    for (const text of [
      "数字用途",
      "期限",
      "仅本次本地演练会话",
      "售后",
      "OEM",
      "商业授权待核实",
      "¥9.9",
      "¥29",
      "¥59",
    ])
      expect(details).toContain(text);
    expect(button(render(), "模拟购买").props.disabled).toBe(true);
    checkConsent(render());
    expect(button(render(), "模拟购买").props.disabled).toBe(false);
    button(render(), "模拟购买").props.onClick!();
    expect(state.commerce.orders).toHaveLength(1);
    expect(state.skin).toBe(original.skin);
    expect(state.credits).toBe(original.credits);
    expect(button(render(), "模拟购买").props.disabled).toBe(true);
    button(render(), "明确应用这款数字车衣").props.onClick!();
    expect(state.skin).toBe("蓝焰竞速");
    expect({
      ...state,
      commerce: original.commerce,
      skin: original.skin,
    }).toEqual(original);
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it("没有onShop的中控/编辑图库可展开实际购买与线下组件，不是死按钮", () => {
    const state = { ...initialState(), skin: "蓝焰竞速" };
    const render = mount(() => WrapGallery({ state, ...callbacks }));
    const initial = render();
    expect(button(initial, "应用这款车衣").props.disabled).toBe(true);
    button(initial, "展开数字商品与同款线下方案").props.onClick!();
    const opened = nodes(render());
    expect(
      opened.some(
        node =>
          node.type === DigitalThemePanel && node.props.themeId === "蓝焰竞速"
      )
    ).toBe(true);
    expect(
      opened.some(
        node =>
          node.type === OfflineThemePanel && node.props.themeId === "蓝焰竞速"
      )
    ).toBe(true);
  });

  it("实际线下组件必须明确车型、时间和同意，记录/取消后数字订单与原状态仍独立", () => {
    let state = initialState();
    const original = state;
    const dispatch = (action: Action) => {
      state = reducer(state, action);
    };
    const render = mount(() =>
      OfflineThemePanel({
        state,
        dispatch,
        notify: vi.fn(),
        themeId: "薄荷海游",
      })
    );
    expect(button(render(), "记录报价／预约意向").props.disabled).toBe(true);
    const selects = nodes(render()).filter(node => node.type === "select");
    selects[0].props.onChange!({
      target: { checked: false, value: "旅行轿车" },
    });
    selects[1].props.onChange!({
      target: { checked: false, value: offlineSlots[1] },
    });
    expect(button(render(), "记录报价／预约意向").props.disabled).toBe(true);
    checkConsent(render());
    button(render(), "记录报价／预约意向").props.onClick!();
    expect(state.commerce.offlineRequests[0]).toMatchObject({
      themeId: "薄荷海游",
      vehicleModel: "旅行轿车",
      preferredTime: offlineSlots[1],
      status: "requested",
    });
    expect(state.commerce.orders).toEqual([]);
    expect(unrelated(state, original)).toEqual(original);
    button(render(), "取消这条线下意向").props.onClick!();
    expect(state.commerce.offlineRequests[0].status).toBe("cancelled");
    expect(unrelated(state, original)).toEqual(original);
  });

  it("实际活动服务事件勾选后记录并取消，不自动报名、付款或扣credits", () => {
    let state = initialState();
    const original = state;
    const dispatch = (action: Action) => {
      state = reducer(state, action);
    };
    const activity = activities.find(item => item.id === "christmas")!;
    const render = mount(() =>
      ActivityServicePanel({ state, dispatch, notify: vi.fn(), activity })
    );
    expect(button(render(), "记录服务意向").props.disabled).toBe(true);
    checkConsent(render());
    button(render(), "记录服务意向").props.onClick!();
    expect(state.commerce.serviceIntents).toHaveLength(1);
    expect(unrelated(state, original)).toEqual(original);
    button(render(), "取消这条服务意向").props.onClick!();
    expect(state.commerce.serviceIntents[0].status).toBe("cancelled");
    expect(unrelated(state, original)).toEqual(original);
  });
});
