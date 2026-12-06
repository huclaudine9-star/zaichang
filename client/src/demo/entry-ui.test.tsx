import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { initialState, reducer } from "./model";
import { CardViewer, CarArtwork } from "./CardStudio";
import ResourceHome from "./ResourceHome";
import NearbyHelp from "./NearbyHelp";
import CockpitCenter from "./CockpitCenter";
import { getARMarkers } from "./ar";
import { applyPreset, getOwnCard } from "./cards";
import { getDigitalSticker, digitalStickers } from "./stickers";
const callbacks = {
  dispatch: () => {},
  notify: () => {},
  phonePage: "nearby" as const,
  setPhonePage: () => {},
  onView: () => {},
  onActivity: () => {},
  onClose: () => {},
};

describe("清晰首页与帮助、结伴、表达", () => {
  it("首页直接展示资源与联系，不以车型分布或完整车卡为前置", () => {
    const html = renderToStaticMarkup(
      <ResourceHome state={initialState()} {...callbacks} />
    );
    expect(html).toContain("附近资源首页");
    expect(html).toContain("AED");
    expect(html).toContain("血氧仪");
    expect(html).toContain("心电监护仪");
    expect(html).toContain("Chiikawa 痛车");
    expect(html).toContain("Hello Kitty 痛车");
    expect(html).toContain("联系挪车");
    expect(html).not.toContain("nbr-selected-card");
    expect(html).not.toContain("车型分布");
    expect(html).not.toContain("看人卡");
  });
  it("合卡总是先车再主人，旧人卡参数不再分出第二页", () => {
    const s = {
      ...initialState(),
      selectedCard: "camp-host",
      cardAudience: "nearby" as const,
    };
    const car = renderToStaticMarkup(
      <CardViewer state={{ ...s, cardKind: "car" }} {...callbacks} />
    );
    const person = renderToStaticMarkup(
      <CardViewer state={{ ...s, cardKind: "person" }} {...callbacks} />
    );
    expect(car).toBe(person);
    expect(car).toContain("阿岚");
    expect(car).toContain("周末一起露营");
    expect(car.indexOf("Chiikawa 痛车")).toBeLessThan(car.indexOf("阿岚"));
    expect(car).toContain("挪车请求");
    expect(car).toContain("赠 1 credit");
    expect(car).not.toContain("看人卡");
    expect(car).not.toContain("授权合成示例");
  });
  it("痛车画面不再显示重复概念说明", () => {
    const html = renderToStaticMarkup(<CarArtwork skin="Hello Kitty蝴蝶结" />);
    expect(html).not.toContain("非真实车型");
    expect(html).not.toContain("IP 未授权");
  });
  it("互助页以具体物资与核对取送为主，不把登记当可交付", () => {
    const html = renderToStaticMarkup(
      <NearbyHelp state={initialState()} {...callbacks} />
    );
    expect(html).toContain("敷料与医用手套");
    expect(html).toContain("敷料 2 包");
    expect(html).toContain("核对并请求取送");
    expect(html).toContain("紧急情况不等 App");
    expect(html).toContain("AED 快速查询");
    expect(html).toContain("120 / 119");
    expect(html).not.toContain("保证可取");
  });
  it("首页AED快捷目标直接挂载查询内容，不必再点标签", () => {
    const html = renderToStaticMarkup(
      <NearbyHelp
        state={{ ...initialState(), helpTab: "aed" }}
        {...callbacks}
      />
    );
    expect(html).toContain("AED资源演练查询");
    expect(html).not.toContain("核对并请求取送");
  });
  it("未确认供电组合不开放取用，也不承诺短充离场", () => {
    const html = renderToStaticMarkup(
      <NearbyHelp
        state={{ ...initialState(), place: "城市驿站" }}
        {...callbacks}
      />
    );
    expect(html).toContain("充气泵");
    expect(html).toContain("适配未确认");
    expect(html).toContain("尚不开放取用");
    expect(html).toContain("不承诺充几分钟能离场");
  });
  it("中控自己的私有草稿直接可看，公开许可不被替换主题打开", () => {
    const s = initialState();
    const html = renderToStaticMarkup(
      <CockpitCenter state={s} {...callbacks} />
    );
    expect(html).toContain("车还小，不太懂事");
    expect(html).toContain("急救药箱");
    expect(html).toContain("我的车与数字车贴");
    const next = reducer(s, { type: "patch", data: applyPreset("family") });
    expect(next.stickerPublic).toBe(false);
    expect(next.carVisibility).toBe("仅自己");
    expect(getOwnCard(next).drivingSticker).toBe("理想就是老婆开心");
  });
  it("AR标注使用公开短车贴，而不是仅抽象车名", () => {
    const marker = getARMarkers(initialState(), 2, 2)[0];
    expect(marker.sticker).toBe("车还小，不太懂事");
    expect(marker.symbol).toBe("smile");
    expect(getARMarkers(initialState(), 2, 25)[0].sticker).toBe(
      "理想就是老婆开心"
    );
    expect(getARMarkers(initialState(), 2, 2, false)).toEqual([]);
  });
  it("数字车贴短版与自定义长度不引入真实车况推断", () => {
    expect(digitalStickers.some(s => s.text.includes("关闭远光"))).toBe(true);
    expect(digitalStickers.some(s => s.text.includes("实习驾驶员"))).toBe(true);
    expect(
      Array.from(getDigitalSticker("一二三四五六七八九十一二三四五六").hudText)
    ).toHaveLength(10);
  });
});
