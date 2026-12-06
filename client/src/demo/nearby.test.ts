import { describe, expect, it } from "vitest";
import { initialState, reducer } from "./model";
import { actorName, parkingCards, requestAllowed, receiverFor } from "./nearby";

describe("回到附近的独立互动", () => {
  it("只有授权示例进入现场，本人需要主动确认", () => {
    const s = initialState();
    expect(parkingCards(s).map(x => x.card.id)).toEqual([
      "camp-host",
      "family-host",
      "park-volunteer",
      "park-medical",
      "park-service",
    ]);
    expect(
      parkingCards({ ...s, myCarConfirmed: true }).map(x => x.card.id)
    ).toContain("self");
    expect(parkingCards({ ...s, place: "上海市" }).map(x => x.card.id)).toEqual(
      [
        "camp-host",
        "family-host",
        "snow-host",
        "park-volunteer",
        "park-medical",
        "park-service",
        "xuhui-host",
        "pudong-host",
      ]
    );
    expect(requestAllowed(s, "dog-host", "move")).toBe(false);
  });
  it("欣赏不造积分或成为联系人，重复操作幂等", () => {
    const s = initialState();
    const a = reducer(s, { type: "near-like", target: "camp-host" });
    expect(a.credits).toBe(s.credits);
    expect(a.contact).toBe("none");
    expect(reducer(a, { type: "near-like", target: "camp-host" })).toBe(a);
  });
  it("赠送扣本人并记接收人，重复nonce或同卡不重复扣款", () => {
    const s = initialState();
    const a = reducer(s, {
      type: "near-gift",
      target: "camp-host",
      reason: "喜欢作品",
      id: "gift-1",
    });
    expect(a.credits).toBe(s.credits - 1);
    expect(a.receivedCredits["camp-host"]).toBe(1);
    expect(
      reducer(a, {
        type: "near-gift",
        target: "camp-host",
        reason: "又点一次",
        id: "gift-2",
      })
    ).toBe(a);
    expect(
      reducer(a, {
        type: "near-gift",
        target: "family-host",
        reason: "喜欢作品",
        id: "gift-1",
      })
    ).toBe(a);
    expect(
      reducer(
        { ...s, credits: 0 },
        {
          type: "near-gift",
          target: "camp-host",
          reason: "喜欢作品",
          id: "gift-1",
        }
      ).creditGifts
    ).toHaveLength(0);
    expect(
      reducer(s, { type: "near-gift", target: "self", reason: "自己", id: "g" })
    ).toBe(s);
  });
  it("拒绝普通交流不妨碍独立工具通知", () => {
    const s = initialState();
    expect(requestAllowed(s, "family-host", "chat")).toBe(false);
    expect(requestAllowed(s, "family-host", "move")).toBe(true);
    expect(
      reducer(s, {
        type: "near-request",
        target: "family-host",
        kind: "chat",
        topic: "想聊",
      })
    ).toBe(s);
    expect(
      reducer(s, {
        type: "near-request",
        target: "family-host",
        kind: "move",
        topic: "出口被挡",
      }).nearRequests
    ).toHaveLength(1);
  });
  it("交流必须由对应接收人明确接受，接受不成为长期联系人", () => {
    const opened = reducer(initialState(), {
      type: "near-request",
      target: "camp-host",
      kind: "chat",
      topic: "想聊贴纸",
    });
    const id = opened.nearRequests[0].id;
    expect(
      reducer(opened, {
        type: "near-progress",
        id,
        status: "accepted",
        actor: "self",
      })
    ).toBe(opened);
    expect(
      reducer(
        { ...opened, inboxAs: "family-host" },
        { type: "near-progress", id, status: "accepted", actor: "family-host" }
      ).nearRequests[0].status
    ).toBe("submitted");
    const accepted = reducer(
      { ...opened, inboxAs: "camp-host" },
      { type: "near-progress", id, status: "accepted", actor: "camp-host" }
    );
    expect(accepted.nearRequests[0].status).toBe("accepted");
    expect(accepted.contact).toBe("none");
    expect(
      reducer(opened, { type: "near-message", id, actor: "self", text: "你好" })
    ).toBe(opened);
    expect(
      reducer(accepted, {
        type: "near-message",
        id,
        actor: "self",
        text: "你好",
      }).nearRequests[0].messages
    ).toHaveLength(1);
  });
  it("接收确认不等于车已移动，最后必须请求者核实", () => {
    let s = reducer(initialState(), {
      type: "near-request",
      target: "camp-host",
      kind: "move",
      topic: "出口被挡",
    });
    const id = s.nearRequests[0].id;
    s = { ...s, inboxAs: "camp-host" };
    s = reducer(s, {
      type: "near-progress",
      id,
      status: "accepted",
      actor: "camp-host",
    });
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "resolved",
        actor: "self",
      })
    ).toBe(s);
    s = reducer(s, {
      type: "near-progress",
      id,
      status: "handling",
      actor: "camp-host",
    });
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "resolved",
        actor: "camp-host",
      })
    ).toBe(s);
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "resolved",
        actor: "self",
      }).nearRequests[0].status
    ).toBe("resolved");
  });
  it("资源登记与接收都不代表可取或运送", () => {
    let s = reducer(initialState(), {
      type: "near-request",
      target: "snow-host",
      kind: "resource",
      topic: "核实AED能否取用",
    });
    const id = s.nearRequests[0].id;
    s = { ...s, inboxAs: "snow-host" };
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "delivering",
        actor: "snow-host",
      })
    ).toBe(s);
    s = reducer(s, {
      type: "near-progress",
      id,
      status: "accepted",
      actor: "snow-host",
    });
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "resolved",
        actor: "self",
      })
    ).toBe(s);
    s = reducer(s, {
      type: "near-progress",
      id,
      status: "ready",
      actor: "snow-host",
    });
    expect(s.nearRequests[0].status).toBe("ready");
    expect(
      reducer(s, {
        type: "near-progress",
        id,
        status: "delivering",
        actor: "snow-host",
      }).nearRequests[0].status
    ).toBe("delivering");
  });
  it("驾驶者变化撤回短时公开，不错换工具与资源接收人", () => {
    const s = {
      ...initialState(),
      nearbyPresence: "愿意聊车" as const,
      presencePublic: true,
      stickerPublic: true,
      locationPublic: true,
      discoverable: true,
      chatOptIn: true,
      toolsOptIn: true,
      resourceOptIn: true,
    };
    const a = reducer(s, { type: "driver", value: "guest" });
    expect(a.presencePublic).toBe(false);
    expect(a.stickerPublic).toBe(false);
    expect(a.locationPublic).toBe(false);
    expect(a.chatOptIn).toBe(false);
    expect(a.toolsOptIn).toBe(true);
    expect(a.resourceOptIn).toBe(true);
    expect(a.toolReceiver).toBe("self");
    const r = {
      id: "r",
      sender: "someone",
      target: "self",
      kind: "move" as const,
      topic: "出口",
      status: "submitted" as const,
      messages: [],
    };
    expect(receiverFor(a, r)).toBe("self");
  });
  it("绑定驾驶者锁止新操作，接收端非驻车也不能确认", () => {
    const s = reducer(
      { ...initialState(), bound: true },
      { type: "vehicle", value: "driving" }
    );
    expect(reducer(s, { type: "near-like", target: "camp-host" })).toBe(s);
    expect(
      reducer(s, {
        type: "near-request",
        target: "camp-host",
        kind: "move",
        topic: "出口",
      })
    ).toBe(s);
    const opened = reducer(initialState(), {
      type: "near-request",
      target: "camp-host",
      kind: "move",
      topic: "出口",
    });
    const driving = {
      ...opened,
      inboxAs: "camp-host",
      vehicle: "driving" as const,
    };
    expect(
      reducer(driving, {
        type: "near-progress",
        id: opened.nearRequests[0].id,
        status: "accepted",
        actor: "camp-host",
      })
    ).toBe(driving);
  });
  it("公开工具接收标识使用车卡别名而非私有人卡昵称", () => {
    expect(actorName(initialState(), "family-host")).toBe("Hello Kitty 痛车");
    expect(actorName(initialState(), "family-host")).not.toBe("林林");
  });
  it("私有主人昵称不经事务发送者和临时消息作者泄漏", () => {
    const privateState = { ...initialState(), nickname: "PRIVATE_SENDER_NAME" };
    expect(actorName(privateState, "self")).toBe("本次参与者");
    expect(
      actorName({ ...privateState, profileVisibility: "本次活动成员" }, "self")
    ).toBe("本次参与者");
    let opened = reducer(privateState, {
      type: "near-request",
      target: "camp-host",
      kind: "chat",
      topic: "周末一起露营",
    });
    const id = opened.nearRequests[0].id;
    opened = reducer(
      { ...opened, inboxAs: "camp-host" },
      { type: "near-progress", id, actor: "camp-host", status: "accepted" }
    );
    const messaged = reducer(opened, {
      type: "near-message",
      id,
      actor: "self",
      text: "可以先确认公共集合点吗？",
    });
    expect(messaged.nearRequests[0].messages[0].author).toBe("本次参与者");
    expect(JSON.stringify(messaged.nearRequests)).not.toContain(
      "PRIVATE_SENDER_NAME"
    );
    expect(
      actorName({ ...privateState, profileVisibility: "授权公开" }, "self")
    ).toBe("PRIVATE_SENDER_NAME");
  });
  it("手机未挂载时换场也撤回旧车辆确认与区位公开", () => {
    const old = {
      ...initialState(),
      myCarConfirmed: true,
      locationPublic: true,
      discoverable: true,
      selectedNearby: "self",
    };
    const changed = reducer(old, {
      type: "patch",
      data: { place: "上海市" },
    });
    expect(changed.myCarConfirmed).toBe(false);
    expect(changed.locationPublic).toBe(false);
    expect(changed.discoverable).toBe(false);
    expect(changed.selectedNearby).toBe("snow-host");
  });
});
