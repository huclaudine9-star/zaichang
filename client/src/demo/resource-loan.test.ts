import { describe, expect, it } from "vitest";
import { initialState, reducer, type DemoState } from "./model";
import {
  getResourceAvailability,
  receiverFor,
  type NearAction,
  type NearRequest,
} from "./nearby";

type RequestAction = Extract<NearAction, { type: "near-request" }>;
const tool: RequestAction = {
  type: "near-request",
  target: "camp-host",
  kind: "resource",
  topic: "借工具 · 手动工具，处理轮胎问题",
  resourceId: "camp-host-tool",
  resourceStock: 2,
  returnable: true,
  assistance: "borrow",
  returnPlan: "30 分钟内在原交接点归还",
};
const availability = (state: DemoState, action = tool) =>
  getResourceAvailability(
    state,
    action.resourceId!,
    action.resourceStock!,
    action.returnable!
  );
const submit = (
  state = initialState(),
  overrides: Partial<RequestAction> = {}
) => reducer(state, { ...tool, ...overrides });
const progress = (
  state: DemoState,
  status: NearRequest["status"],
  actor = "camp-host"
) =>
  reducer(state, {
    type: "near-progress",
    id: state.nearRequests.at(-1)!.id,
    actor,
    status,
  });
const ready = (state: DemoState) => {
  state = { ...state, inboxAs: "camp-host" };
  return progress(progress(state, "accepted"), "ready");
};
const receive = (state: DemoState) => progress(state, "resolved", "self");
const loan = () => receive(ready(submit(initialState(), { resourceUnits: 2 })));

describe("资源供给、交付与归还分别记录", () => {
  it("默认一件；验证整数数量、归还约定、资源归属，不设置积分门槛", () => {
    const base = { ...initialState(), credits: 0 };
    const opened = submit(base);
    expect(opened.nearRequests[0].resourceUnits).toBe(1);
    expect(opened.credits).toBe(0);
    expect(opened.nearRequests[0].loanState).toBeUndefined();
    expect(opened.nearRequests[0].problemResult).toBe("unknown");
    for (const units of [0, -1, 0.5, 3, NaN, Infinity]) {
      expect(submit(base, { resourceUnits: units })).toBe(base);
    }
    for (const stock of [0, -1, 1.5, NaN, Infinity]) {
      expect(submit(base, { resourceStock: stock })).toBe(base);
    }
    expect(submit(base, { returnPlan: " " })).toBe(base);
    expect(submit(base, { resourceId: "family-host-tool" })).toBe(base);
    expect(submit(base, { kind: "move" })).toBe(base);
    expect(submit(base, { loanState: "returned" })).toBe(base);
    expect(submit(base, { problemResult: "resolved" })).toBe(base);
    expect(
      getResourceAvailability(base, "camp-host-tool", Infinity, true)
    ).toBe(0);
    expect(getResourceAvailability(base, "camp-host-tool", 0, true)).toBe(0);
  });

  it("仅请求者核实交付后占用数量；借出挡新借且重复交付不重复耗用", () => {
    const submitted = submit(initialState(), { resourceUnits: 2 });
    expect(availability(submitted)).toBe(2);
    expect(submit(submitted, { resourceUnits: 1 })).toBe(submitted);
    const prepared = ready(submitted);
    expect(availability(prepared)).toBe(2);
    expect(progress(prepared, "resolved", "camp-host")).toBe(prepared);
    const received = receive(prepared);
    expect(received.nearRequests[0].loanState).toBe("out");
    expect(availability(received)).toBe(0);
    expect(submit(received)).toBe(received);
    expect(submit(received, { resourceStock: 99 })).toBe(received);
    expect(submit(received, { returnable: false })).toBe(received);
    expect(receive(received)).toBe(received);
    expect(availability(receive(received))).toBe(0);
    const waitingDelivery = {
      ...received,
      nearRequests: [
        ...received.nearRequests,
        { ...prepared.nearRequests[0], id: "pending-second-delivery" },
      ],
    };
    expect(receive(waitingDelivery)).toBe(waitingDelivery);
  });

  it("请求者声明归还不恢复库存，持有人且匹配接收身份确认后才恢复", () => {
    const prepared = ready(submit());
    const early = {
      type: "near-return",
      id: prepared.nearRequests[0].id,
      actor: "self",
      stage: "return-declared",
    } as const;
    expect(reducer(prepared, early)).toBe(prepared);
    const received = loan();
    const id = received.nearRequests[0].id;
    const declaration = {
      type: "near-return",
      id,
      actor: "self",
      stage: "return-declared",
    } as const;
    const confirmation = {
      type: "near-return",
      id,
      actor: "camp-host",
      stage: "returned",
    } as const;
    expect(reducer(received, confirmation)).toBe(received);
    expect(reducer(received, { ...declaration, actor: "camp-host" })).toBe(
      received
    );
    const declared = reducer(received, declaration);
    expect(declared.nearRequests[0].loanState).toBe("return-declared");
    expect(availability(declared)).toBe(0);
    expect(submit(declared)).toBe(declared);
    expect(reducer(declared, declaration)).toBe(declared);
    expect(reducer(declared, { ...confirmation, actor: "self" })).toBe(
      declared
    );
    expect(reducer(declared, { ...confirmation, actor: "family-host" })).toBe(
      declared
    );
    const wrongInbox = { ...declared, inboxAs: "family-host" };
    expect(reducer(wrongInbox, confirmation)).toBe(wrongInbox);
    const returned = reducer(declared, confirmation);
    expect(returned.nearRequests[0].loanState).toBe("returned");
    expect(availability(returned)).toBe(2);
    expect(reducer(returned, confirmation)).toBe(returned);
    expect(submit(returned).nearRequests).toHaveLength(2);
  });

  it("消耗品按每次实际交付扣减，不需要归还也不能伪造退回恢复数量", () => {
    const material: RequestAction = {
      ...tool,
      resourceId: "camp-host-material",
      resourceStock: 3,
      resourceUnits: 2,
      assistance: "deliver",
      returnable: false,
      returnPlan: undefined,
    };
    let state = reducer(initialState(), material);
    state = ready(state);
    expect(receive(state)).toBe(state);
    expect(availability(state, material)).toBe(3);
    state = receive(progress(state, "delivering"));
    expect(availability(state, material)).toBe(1);
    expect(state.nearRequests[0].loanState).toBeUndefined();
    expect(
      reducer(state, {
        type: "near-return",
        id: state.nearRequests[0].id,
        actor: "self",
        stage: "return-declared",
      })
    ).toBe(state);
    expect(receive(state)).toBe(state);
    const next = reducer(state, { ...material, resourceUnits: 1 });
    state = receive(progress(ready(next), "delivering"));
    expect(availability(state, material)).toBe(0);
    expect(reducer(state, { ...material, resourceUnits: 1 })).toBe(state);
  });

  it("车辆或需求结果独立且仅由请求者记录，不影响交付、借出或归还", () => {
    let state = loan();
    const id = state.nearRequests[0].id;
    expect(state.nearRequests[0].problemResult).toBe("unknown");
    const outcome = {
      type: "near-outcome",
      id,
      actor: "self",
      result: "unresolved",
    } as const;
    expect(reducer(state, { ...outcome, actor: "camp-host" })).toBe(state);
    for (const result of ["unresolved", "resolved", "unknown"] as const) {
      state = reducer(state, { ...outcome, result });
      expect(state.nearRequests[0].problemResult).toBe(result);
      expect(state.nearRequests[0].status).toBe("resolved");
      expect(state.nearRequests[0].loanState).toBe("out");
      expect(availability(state)).toBe(0);
    }
    state = reducer(state, outcome);
    state = reducer(state, {
      type: "near-return",
      id,
      actor: "self",
      stage: "return-declared",
    });
    state = reducer(state, {
      type: "near-return",
      id,
      actor: "camp-host",
      stage: "returned",
    });
    expect(state.nearRequests[0].problemResult).toBe("unresolved");
    expect(availability(state)).toBe(2);
    const pending = submit();
    expect(
      reducer(pending, { ...outcome, id: pending.nearRequests[0].id })
    ).toBe(pending);
  });

  it("借还和独立结果在驾驶或待恢复时锁止，非绑定手机也不能操作新资源协议", () => {
    const received = loan();
    const id = received.nearRequests[0].id;
    const declaration = {
      type: "near-return",
      id,
      actor: "self",
      stage: "return-declared",
    } as const;
    const confirmation = {
      type: "near-return",
      id,
      actor: "camp-host",
      stage: "returned",
    } as const;
    const declared = reducer(received, declaration);
    for (const lock of [
      { vehicle: "driving" as const, bound: true },
      { vehicle: "driving" as const, bound: false },
      { vehicle: "parked" as const, resumeNeeded: true },
    ]) {
      const base = { ...initialState(), ...lock };
      expect(submit(base)).toBe(base);
      const blockedReady = { ...ready(submit()), ...lock };
      expect(receive(blockedReady)).toBe(blockedReady);
      const blockedLoan = { ...received, ...lock };
      expect(reducer(blockedLoan, declaration)).toBe(blockedLoan);
      expect(
        reducer(blockedLoan, {
          type: "near-outcome",
          id,
          actor: "self",
          result: "resolved",
        })
      ).toBe(blockedLoan);
      const blockedReturn = { ...declared, ...lock };
      expect(reducer(blockedReturn, confirmation)).toBe(blockedReturn);
    }
  });

  it("本人车资源由资源持有人确认归还，不误用驾驶者或工具通知接收人", () => {
    const record: NearRequest = {
      id: "incoming-resource",
      sender: "camp-host",
      target: "self",
      kind: "resource",
      topic: "归还工具",
      status: "resolved",
      messages: [],
      resourceId: "self-tool",
      resourceStock: 1,
      returnable: true,
      returnPlan: "原处归还",
      loanState: "return-declared",
    };
    const state = {
      ...initialState(),
      driverId: "self" as const,
      toolReceiver: "self" as const,
      resourceHolder: "guest" as const,
      inboxAs: "guest",
      nearRequests: [record],
    };
    expect(receiverFor(state, record)).toBe("guest");
    expect(
      reducer(state, {
        type: "near-return",
        id: record.id,
        actor: "self",
        stage: "returned",
      })
    ).toBe(state);
    const returned = reducer(state, {
      type: "near-return",
      id: record.id,
      actor: "guest",
      stage: "returned",
    });
    expect(getResourceAvailability(returned, "self-tool", 1, true)).toBe(1);
  });

  it("带到车旁与到场协助先声明出发，旧无元数据的资源仍沿用原协议", () => {
    for (const assistance of ["deliver", "assist"] as const) {
      let state = ready(submit(initialState(), { assistance }));
      expect(receive(state)).toBe(state);
      state = receive(progress(state, "delivering"));
      expect(state.nearRequests[0].assistance).toBe(assistance);
      expect(state.nearRequests[0].loanState).toBe("out");
      expect(state.nearRequests[0].problemResult).toBe("unknown");
    }
    const borrowing = ready(submit());
    expect(progress(borrowing, "delivering")).toBe(borrowing);
    const legacy = ready(
      reducer(initialState(), {
        type: "near-request",
        target: "camp-host",
        kind: "resource",
        topic: "核对资源",
      })
    );
    const completed = receive(legacy);
    expect(completed.nearRequests[0].status).toBe("resolved");
    expect(completed.nearRequests[0].resourceId).toBeUndefined();
    expect(completed.nearRequests[0].loanState).toBeUndefined();
  });
});
