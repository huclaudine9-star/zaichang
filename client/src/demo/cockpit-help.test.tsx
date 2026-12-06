import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement, ReactNode } from "react";
import { skins } from "./cards";
import CarActions from "./CarActions";
import CockpitCenter from "./CockpitCenter";
import CockpitHelp, {
  cockpitResourceActionProps,
  getCockpitProblemResources,
} from "./CockpitHelp";
import WrapGallery, { createSkinApplication } from "./WrapGallery";
import { initialState, reducer, type Action, type DemoState } from "./model";
import { getResourceAvailability } from "./nearby";
import { getVisibleResources, resourceCatalog } from "./resource-catalog";
import { commerceCatalog } from "./commerce";

// Hook slots only for direct finite component-event tests, without a browser/DOM dependency.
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
    useEffect: (...args: Parameters<typeof react.useEffect>) => {
      if (!hooks.direct) react.useEffect(...args);
    },
    useId: () => (hooks.direct ? "cockpit-test" : react.useId()),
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
  setPhonePage: () => {},
};
const html = (state: DemoState) =>
  renderToStaticMarkup(<CockpitHelp state={state} {...callbacks} />);
type NodeProps = {
  children?: ReactNode;
  onClick?: () => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
  onChange?: (event: { target: { value?: string; checked?: boolean } }) => void;
  type?: string;
  id?: string;
  disabled?: boolean;
  "aria-label"?: string;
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
function mount(factory: () => ReactNode) {
  hooks.direct = true;
  hooks.values = [];
  return () => {
    hooks.cursor = 0;
    return factory();
  };
}
const tool = resourceCatalog.find(
  resource => resource.id === "camp-host-jumpstarter"
)!;
const submitted = (state = initialState()) =>
  reducer(state, {
    type: "near-request",
    target: tool.target,
    kind: "resource",
    topic: "电瓶亏电，核对12V启动工具",
    resourceId: tool.id,
    resourceStock: tool.quantity,
    resourceUnits: 1,
    returnable: tool.returnable,
    assistance: "borrow",
    returnPlan: "30分钟内原交接点归还",
  });

describe("中控问题求助复用目录与驻车边界", () => {
  it("三个需求与手机的同一公开资源目录一致，全上海包含公园且不读取私有装备", () => {
    const state = {
      ...initialState(),
      nickname: "SECRET_NAME",
      equipment: ["SECRET_EQUIPMENT"],
    };
    const visible = getVisibleResources(state);
    expect(getCockpitProblemResources(state, "battery")).toEqual(
      visible.filter(item => item.category === "jumpstarter")
    );
    expect(getCockpitProblemResources(state, "tire")).toEqual(
      visible.filter(item => ["pump", "jack"].includes(item.category))
    );
    expect(getCockpitProblemResources(state, "tools")).toEqual(
      visible.filter(item =>
        ["jumpstarter", "pump", "jack"].includes(item.category)
      )
    );
    const city = getCockpitProblemResources(
      { ...state, place: "上海市" },
      "battery"
    );
    expect(city.length).toBeGreaterThan(
      getCockpitProblemResources(state, "battery").length
    );
    for (const resource of getCockpitProblemResources(state, "battery"))
      expect(city).toContainEqual(resource);
    const markup = html(state);
    for (const text of [
      "电瓶亏电",
      "轮胎问题",
      "缺工具",
      "应急启动电源",
      "我发出的求助",
      "接收端演练 / 归还确认",
      "不等待App",
    ])
      expect(markup).toContain(text);
    expect(markup).not.toContain("SECRET_NAME");
    expect(markup).not.toContain("SECRET_EQUIPMENT");
    expect(markup).not.toContain("公共 AED 信息样式");
  });
  it("表单绑定确切提供者和resourceId，不把12V启动替换成220V供电", () => {
    const props = cockpitResourceActionProps(tool);
    expect(props).toMatchObject({
      cardId: "camp-host",
      resourceId: "camp-host-jumpstarter",
      resourceQuantity: tool.quantity,
      returnable: true,
      compact: true,
      initialKind: "resource",
    });
    expect(props.assistanceOptions).toEqual(["borrow", "deliver", "assist"]);
    expect(props.resourceName).toContain("12V");
    const other = resourceCatalog.find(
      resource => resource.id === "camp-host-pump"
    )!;
    expect(cockpitResourceActionProps(other).resourceId).not.toBe(
      props.resourceId
    );
    const markup = renderToStaticMarkup(
      <CarActions {...props} state={initialState()} {...callbacks} />
    );
    expect(markup).toContain("资源请求 · 先确认事项");
    expect(markup).toContain("归还约定（必填）");
    expect(markup).toContain("等待对方明确回应");
  });
  it("实际点击具体提供者展开的就是共享CarActions；手机历史求助在中控可查看且不自动切换角色", () => {
    const state = submitted();
    const render = mount(() => CockpitHelp({ state, ...callbacks }));
    button(render(), "联系这位提供者").props.onClick!();
    const selectedForm = nodes(render()).find(node => node.type === CarActions);
    expect(selectedForm).toBeDefined();
    expect(selectedForm!.props.cardId).toBe("camp-host");
    expect(selectedForm!.props.resourceId).toBe("camp-host-jumpstarter");
    button(render(), "我发出的求助").props.onClick!();
    expect(renderToStaticMarkup(render())).toContain(
      "电瓶亏电，核对12V启动工具"
    );
    expect(renderToStaticMarkup(render())).toContain("已提交 · 等待对方");
    button(render(), "电瓶亏电，核对12V启动工具").props.onClick!();
    const continued = nodes(render()).find(node => node.type === CarActions)!;
    expect(continued.props.resourceId).toBe(tool.id);
    button(render(), "接收端演练 / 归还确认").props.onClick!();
    const receiver = nodes(render()).find(node => node.type === CockpitCenter)!;
    expect(receiver.props.initialTab).toBe("inbox");
    expect(receiver.props.hideTabs).toBe(true);
    expect(state.inboxAs).toBe("self");
    expect(state.nearRequests[0].status).toBe("submitted");
  });
  it("手机在全上海发出的求助切回公园仍可接续，但不绕过当前目录再发新请求", () => {
    const cityTool = resourceCatalog.find(
      item => item.id === "snow-host-pump"
    )!;
    let state = reducer(
      { ...initialState(), place: "上海市" },
      {
        type: "near-request",
        target: cityTool.target,
        kind: "resource",
        topic: "徐汇工具交接历史",
        resourceId: cityTool.id,
        resourceStock: cityTool.quantity,
        returnable: true,
        assistance: "borrow",
        returnPlan: "当天原处归还",
      }
    );
    state = reducer(state, { type: "patch", data: { place: "漕河泾公园" } });
    const actions: Action[] = [];
    const render = mount(() =>
      CockpitHelp({
        state,
        ...callbacks,
        dispatch: action => actions.push(action),
      })
    );
    button(render(), "我发出的求助").props.onClick!();
    expect(renderToStaticMarkup(render())).toContain("徐汇工具交接历史");
    button(render(), "徐汇工具交接历史").props.onClick!();
    const tree = render();
    expect(renderToStaticMarkup(tree)).toContain(
      "保留已有交接记录，不发起新请求"
    );
    const form = nodes(tree).find(node => node.type === CarActions)!;
    (form.props.dispatch as (action: Action) => void)({
      type: "near-request",
      target: cityTool.target,
      kind: "resource",
      topic: "不能跨范围新增",
    });
    expect(actions).toEqual([]);
  });
  it("驾驶、未知、接管和待恢复连非绑定手机也不显示问题、表单或演练接收控件", () => {
    for (const state of [
      { ...initialState(), vehicle: "driving" as const, bound: false },
      { ...initialState(), vehicle: "unknown" as const },
      { ...initialState(), vehicle: "takeover" as const },
      { ...initialState(), resumeNeeded: true },
    ]) {
      expect(html(state)).toBe("");
      expect(
        renderToStaticMarkup(
          <CockpitCenter state={state} {...callbacks} initialTab="inbox" />
        )
      ).toBe("");
    }
  });
});

describe("中控共享表单与原接收端的真实事件闭环", () => {
  it("确认对象才提交；显式选提供者接收，交付由本人确认，归还和未解决结果独立", () => {
    let state = { ...initialState(), credits: 0 };
    const actions: Action[] = [];
    const dispatch = (action: Action) => {
      actions.push(action);
      state = reducer(state, action);
    };
    const props = cockpitResourceActionProps(tool);
    let render = mount(() =>
      CarActions({ state, dispatch, notify: callbacks.notify, ...props })
    );
    let tree = render();
    nodes(tree).find(node => node.type === "form")!.props.onSubmit!({
      preventDefault: () => {},
    });
    expect(actions).toEqual([]);
    nodes(tree).find(
      node => node.type === "input" && node.props.id?.endsWith("return-plan")
    )!.props.onChange!({ target: { value: "30分钟内原交接点归还" } });
    nodes(tree).find(
      node => node.type === "input" && node.props.type === "checkbox"
    )!.props.onChange!({ target: { checked: true } });
    tree = render();
    expect(button(tree, "确认提交资源请求").props.disabled).toBe(false);
    nodes(tree).find(node => node.type === "form")!.props.onSubmit!({
      preventDefault: () => {},
    });
    expect(actions[0]).toMatchObject({
      type: "near-request",
      target: tool.target,
      resourceId: tool.id,
      resourceStock: tool.quantity,
      resourceUnits: 1,
      assistance: "borrow",
      returnable: true,
    });
    expect(state.nearRequests).toHaveLength(1);
    expect(state.nearRequests[0].status).toBe("submitted");
    expect(state.nearRequests[0].problemResult).toBe("unknown");
    expect(state.credits).toBe(0);

    render = mount(() =>
      CockpitCenter({
        state,
        dispatch,
        notify: callbacks.notify,
        setPhonePage: callbacks.setPhonePage,
        initialTab: "inbox",
        hideTabs: true,
      })
    );
    expect(renderToStaticMarkup(render())).not.toContain("确认接收");
    nodes(render()).find(
      node =>
        node.type === "select" && node.props["aria-label"] === "演练接收人"
    )!.props.onChange!({ target: { value: tool.target } });
    button(render(), "确认接收").props.onClick!();
    expect(state.nearRequests[0].status).toBe("accepted");
    button(render(), "核对：资源可取").props.onClick!();
    expect(state.nearRequests[0].status).toBe("ready");
    expect(getResourceAvailability(state, tool.id, tool.quantity, true)).toBe(
      tool.quantity
    );

    render = mount(() =>
      CarActions({ state, dispatch, notify: callbacks.notify, ...props })
    );
    button(render(), "确认已收到资源").props.onClick!();
    expect(state.nearRequests[0].status).toBe("resolved");
    expect(state.nearRequests[0].loanState).toBe("out");
    expect(state.nearRequests[0].problemResult).toBe("unknown");
    expect(renderToStaticMarkup(render())).toContain(
      "已确认资源交付，不代表车辆或需求已解决"
    );
    nodes(render()).find(node => node.type === "select")!.props.onChange!({
      target: { value: "unresolved" },
    });
    button(render(), "发起归还").props.onClick!();
    expect(state.nearRequests[0].loanState).toBe("return-declared");
    expect(getResourceAvailability(state, tool.id, tool.quantity, true)).toBe(
      tool.quantity - 1
    );

    render = mount(() =>
      CockpitCenter({
        state,
        dispatch,
        notify: callbacks.notify,
        setPhonePage: callbacks.setPhonePage,
        initialTab: "inbox",
        hideTabs: true,
      })
    );
    button(render(), "确认已归还").props.onClick!();
    expect(state.nearRequests[0].loanState).toBe("returned");
    expect(state.nearRequests[0].problemResult).toBe("unresolved");
    expect(getResourceAvailability(state, tool.id, tool.quantity, true)).toBe(
      tool.quantity
    );
    expect(actions.filter(action => action.type === "near-progress")).toEqual([
      {
        type: "near-progress",
        id: "near-1",
        actor: "camp-host",
        status: "accepted",
      },
      {
        type: "near-progress",
        id: "near-1",
        actor: "camp-host",
        status: "ready",
      },
      {
        type: "near-progress",
        id: "near-1",
        actor: "self",
        status: "resolved",
      },
    ]);
  });
  it("爱车的主要装扮按钮在中控展开同一图库，明确应用仅改skin且保留车贴与权限", () => {
    let state = initialState();
    const skin = "蓝焰竞速";
    expect(createSkinApplication(state, skin)).toBeNull();
    const product = commerceCatalog.find(item => item.themeId === skin && item.kind === "wrap")!;
    state = reducer(state, {
      type: "commerce-purchase",
      productId: product.id,
      priceCents: product.priceCents,
      consent: true,
    });
    const actions: Action[] = [];
    const render = mount(() =>
      CockpitCenter({
        state,
        ...callbacks,
        dispatch: action => actions.push(action),
      })
    );
    const defaultTree = render();
    expect(renderToStaticMarkup(defaultTree)).toContain("来装扮一下我的爱车");
    expect(renderToStaticMarkup(defaultTree)).toContain(state.carFeatures[0]);
    expect(nodes(defaultTree).some(node => node.type === WrapGallery)).toBe(
      false
    );
    button(defaultTree, "展开车衣图库 · 预览与应用").props.onClick!();
    const gallery = nodes(render()).find(node => node.type === WrapGallery)!;
    expect(gallery).toBeDefined();
    expect(gallery.props.state).toBe(state);
    const application = createSkinApplication(state, skin)!;
    expect(application).not.toBeNull();
    (gallery.props.dispatch as (action: Action) => void)(application);
    expect(actions).toEqual([{ type: "patch", data: { skin } }]);
    const next = reducer(state, actions[0]);
    expect(next).toEqual({ ...state, skin });
  });
});
