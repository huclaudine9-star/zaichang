import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CardGallery, CardViewer } from "./CardStudio";
import {
  getCardReturnTarget,
  initialState,
  reducer,
  type DemoState,
} from "./model";
import { getHostCard } from "./cards";
import Phone from "./Phone";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  onClose: () => {},
  onView: () => {},
};
const view = (state: DemoState) =>
  renderToStaticMarkup(<CardViewer state={state} {...callbacks} />);

describe("卡片读者视角与展示入口", () => {
  it("自己的私有人卡在附近读者视角不可见", () => {
    const html = view({
      ...initialState(),
      selectedCard: "self",
      cardKind: "person",
      cardAudience: "nearby",
      bio: "PRIVATE_BIO_TEST",
    });
    expect(html).not.toContain("PRIVATE_BIO_TEST");
  });
  it("公开车卡不泄漏私有人卡的姓名、爱好和话题", () => {
    const state = {
      ...initialState(),
      selectedCard: "self",
      cardKind: "car" as const,
      cardAudience: "nearby" as const,
      carVisibility: "授权公开",
      nickname: "PRIVATE_NAME_TEST",
      bio: "PRIVATE_BIO_TEST",
      hobbies: ["PRIVATE_HOBBY_TEST"],
      conversationHooks: ["PRIVATE_PERSON_HOOK"],
      carAlias: "PUBLIC_CAR_ALIAS",
      carConversationHooks: ["PUBLIC_CAR_HOOK"],
    };
    const html = view(state);
    for (const privateText of [
      "PRIVATE_NAME_TEST",
      "PRIVATE_BIO_TEST",
      "PRIVATE_HOBBY_TEST",
      "PRIVATE_PERSON_HOOK",
    ])
      expect(html).not.toContain(privateText);
    expect(html).toContain("PUBLIC_CAR_ALIAS");
    expect(html).toContain("PUBLIC_CAR_HOOK");
  });
  it("另一场的报名不能读取亲子成员人卡", () => {
    const state = reducer(
      {
        ...initialState(),
        selectedCard: "family-host",
        cardKind: "person",
        cardAudience: "members",
      },
      { type: "join", id: "music" }
    );
    expect(view(state)).not.toContain(getHostCard("family").bio);
    const joined = reducer(
      { ...state, selected: "family" },
      { type: "join", id: "family" }
    );
    expect(view(joined)).toContain(getHostCard("family").bio);
  });
  it("不能把自己视角套在他人私有成员卡上", () => {
    const state = {
      ...initialState(),
      selectedCard: "family-host",
      cardKind: "person" as const,
      cardAudience: "self" as const,
    };
    expect(view(state)).not.toContain(getHostCard("family").bio);
  });
  it("未授权车卡不显示痛车海报或自述特征", () => {
    const state = {
      ...initialState(),
      selectedCard: "self",
      cardKind: "car" as const,
      cardAudience: "nearby" as const,
      carFeatures: ["PRIVATE_FEATURE_TEST"],
    };
    const html = view(state);
    expect(html).not.toContain("PRIVATE_FEATURE_TEST");
    expect(html).not.toContain("/async-images/");
  });
  it("公开但未被发现的本人车卡不进入附近展廊", () => {
    const state = {
      ...initialState(),
      carAlias: "OWN_GALLERY_TEST",
      carVisibility: "授权公开",
    };
    const hidden = renderToStaticMarkup(
      <CardGallery state={state} {...callbacks} />
    );
    expect(hidden).not.toContain("OWN_GALLERY_TEST");
    const shown = renderToStaticMarkup(
      <CardGallery
        state={{
          ...state,
          discoverable: true,
          myCarConfirmed: true,
          locationPublic: true,
        }}
        {...callbacks}
      />
    );
    expect(shown).toContain("OWN_GALLERY_TEST");
  });
  it("绑定驾驶者手机时，新增卡片页也收屏", () => {
    const state = reducer(
      { ...initialState(), bound: true },
      { type: "vehicle", value: "driving" }
    );
    const html = renderToStaticMarkup(
      <Phone
        state={state}
        dispatch={() => {}}
        notify={() => {}}
        phonePage="cardview"
        setPhonePage={() => {}}
      />
    );
    expect(html).toContain("先专注路上");
    expect(html).not.toContain("PUBLIC_CAR_ALIAS");
    expect(html).not.toContain("/async-images/");
  });
  it("跨端改变选场后，共享状态仍保留卡片的来源活动", () => {
    const opened = reducer(initialState(), {
      type: "patch",
      data: {
        cardReturn: { page: "detail", activityId: "music" },
        selectedCard: "camp-host",
      },
    });
    const switched = reducer(opened, {
      type: "patch",
      data: { selected: "travel" },
    });
    const origin = getCardReturnTarget(switched);
    expect(origin).toEqual({ page: "detail", activityId: "music" });
    const restored = reducer(switched, {
      type: "patch",
      data: { selected: origin.activityId, cardReturn: null },
    });
    const html = renderToStaticMarkup(
      <Phone
        state={restored}
        dispatch={() => {}}
        notify={() => {}}
        phonePage={origin.page}
        setPhonePage={() => {}}
      />
    );
    expect(html).toContain("带一首歌，坐一会儿");
    expect(restored.cardReturn).toBeNull();
  });
  it("原本场次仍报名则回原群，取消报名则回该活动详情", () => {
    const joined = reducer(initialState(), { type: "join", id: "music" });
    const opened = reducer(joined, {
      type: "patch",
      data: {
        cardReturn: { page: "together", activityId: "music" },
        selected: "travel",
      },
    });
    expect(getCardReturnTarget(opened)).toEqual({
      page: "together",
      activityId: "music",
    });
    const cancelled = reducer(opened, { type: "leave", id: "music" });
    expect(getCardReturnTarget(cancelled)).toEqual({
      page: "detail",
      activityId: "music",
    });
  });
});
