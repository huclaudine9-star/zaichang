import { describe, expect, it } from "vitest";
import { initialState, reducer } from "./model";
import {
  applyPreset,
  canSee,
  getCard,
  getHostCard,
  getOwnCard,
  hasCardMembership,
  isOwnDiscoverable,
  presets,
  skins,
  wrapCategories,
} from "./cards";

describe("独立卡片内容与隐私", () => {
  it("本人能编辑私有卡，但访客不能读取", () => {
    expect(canSee("仅自己", "self", false)).toBe(true);
    expect(canSee("仅自己", "nearby", true)).toBe(false);
    expect(canSee("仅自己", "members", true)).toBe(false);
  });
  it("成员可见必须同时有同场报名和同场卡片", () => {
    const state = reducer(initialState(), { type: "join", id: "music" });
    const family = getHostCard("dogs");
    expect(hasCardMembership(state, family)).toBe(false);
    expect(
      canSee(
        family.profileVisibility,
        "members",
        hasCardMembership(state, family)
      )
    ).toBe(false);
    const joined = reducer(
      { ...state, selected: "dogs" },
      { type: "join", id: "dogs" }
    );
    expect(hasCardMembership(joined, family)).toBe(true);
    expect(
      canSee(
        family.profileVisibility,
        "members",
        hasCardMembership(joined, family)
      )
    ).toBe(true);
  });
  it("公开车卡与被发现是两个独立开关", () => {
    const initial = initialState();
    expect(isOwnDiscoverable(initial)).toBe(false);
    expect(isOwnDiscoverable({ ...initial, carVisibility: "授权公开" })).toBe(
      false
    );
    expect(isOwnDiscoverable({ ...initial, discoverable: true })).toBe(false);
    expect(
      isOwnDiscoverable({
        ...initial,
        carVisibility: "授权公开",
        discoverable: true,
        myCarConfirmed: true,
        locationPublic: true,
      })
    ).toBe(true);
    expect(
      isOwnDiscoverable({
        ...initial,
        carVisibility: "授权公开",
        discoverable: true,
        myCarConfirmed: true,
        locationPublic: true,
        vehicle: "driving",
      })
    ).toBe(false);
  });
  it("人卡私有不影响单独授权车卡", () => {
    const card = getOwnCard({ ...initialState(), carVisibility: "授权公开" });
    expect(canSee(card.carVisibility, "nearby", false)).toBe(true);
    expect(canSee(card.profileVisibility, "nearby", false)).toBe(false);
  });
  it("人卡与车卡的话题分别编辑，不能互相覆盖", () => {
    const state = reducer(initialState(), {
      type: "patch",
      data: {
        conversationHooks: ["只对人卡公开的兴趣"],
        carConversationHooks: ["车卡收纳话题"],
      },
    });
    const card = getOwnCard(state);
    expect(card.hooks).toEqual(["只对人卡公开的兴趣"]);
    expect(card.carHooks).toEqual(["车卡收纳话题"]);
  });
  it("三套示例仅填内容，不自动公开或加入活动", () => {
    for (const preset of presets) {
      const patch = applyPreset(preset.id);
      expect(patch.profileVisibility).toBeUndefined();
      expect(patch.carVisibility).toBeUndefined();
      expect(patch.discoverable).toBeUndefined();
      expect(patch.registrations).toBeUndefined();
      const state = reducer(initialState(), { type: "patch", data: patch });
      expect(state.profileVisibility).toBe("仅自己");
      expect(state.registrations).toEqual([]);
    }
  });
  it("示例不保存研究对象的收入、年龄、医疗或儿童字段", () => {
    const data = JSON.stringify(presets);
    for (const word of [
      "家庭年收入",
      "29岁",
      "6个月",
      "过敏史",
      "住址",
      "车牌",
      "6月龄",
    ])
      expect(data).not.toContain(word);
  });
  it("两种角色主题引用各自独立的已提交生成视觉", () => {
    const generated = skins.filter(s => /Chiikawa|Hello Kitty/.test(s.id));
    expect(generated).toHaveLength(2);
    expect(generated[0].image).not.toBe(generated[1].image);
    expect(generated[0].image).toContain("/manus-storage/public/");
  });
  it("车衣有十三款、五类，新八款各有独立托管效果图", () => {
    expect(skins).toHaveLength(13);
    expect(new Set(skins.map(theme => theme.id)).size).toBe(13);
    expect(new Set(skins.map(theme => theme.category))).toEqual(
      new Set(wrapCategories)
    );
    const added = skins.slice(5);
    expect(added).toHaveLength(8);
    expect(new Set(added.map(theme => theme.image)).size).toBe(8);
    for (const theme of added)
      expect(theme.image).toMatch(/^\/manus-storage\/public\/async-images\//);
  });
  it("收藏和话题申请不把用户变成联系人", () => {
    const state = reducer(initialState(), {
      type: "patch",
      data: {
        savedCars: ["camp-host"],
        cardRequests: { "camp-host": "收纳话题" },
      },
    });
    expect(state.contact).toBe("none");
    expect(state.registrations).toEqual([]);
    expect(getCard(state, "camp-host").id).toBe("camp-host");
  });
});
