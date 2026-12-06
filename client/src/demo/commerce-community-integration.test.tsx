import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Phone from "./Phone";
import CultureExplore from "./CultureExplore";
import ResourceHome from "./ResourceHome";
import { initialState, primaryPage, secondaryBackPage, type Page } from "./model";

const callbacks = {
  dispatch: () => {},
  notify: () => {},
  setPhonePage: () => {},
  onView: () => {},
};
const phone = (page: Page, state = initialState()) =>
  renderToStaticMarkup(<Phone state={state} phonePage={page} {...callbacks} />);

describe("装扮与感谢接入现有蓝色三导航", () => {
  it("商店与感谢是二级页面，保留三个主入口并回各自来源", () => {
    const state = initialState();
    expect(primaryPage("shop", state)).toBe("culture");
    expect(primaryPage("gratitude", state)).toBe("nearby");
    expect(secondaryBackPage("shop", state, "cards")).toBe("cards");
    expect(secondaryBackPage("gratitude", state, "detail")).toBe("detail");
    for (const page of ["shop", "gratitude"] as const) {
      const html = phone(page);
      const nav = html.match(/<nav class="phone-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
      expect(nav.match(/<button/g)).toHaveLength(3);
      for (const label of ["寻求帮助", "一起出去玩", "装扮爱车"])
        expect(nav).toContain(label);
      expect(html).toContain(page === "shop" ? "把喜欢的车衣带走" : "一次帮忙，一句谢谢");
    }
  });
  it("资源首页保留资源优先，新增感谢而不是以商店替换首页", () => {
    const html = renderToStaticMarkup(<ResourceHome state={initialState()} {...callbacks} />);
    expect(html).toContain("AED");
    expect(html).toContain("演一次完整相遇");
    expect(html).toContain("演一次互助感谢");
    const culture = renderToStaticMarkup(<CultureExplore state={initialState()} {...callbacks} />);
    expect(culture).toContain("试穿喜欢的车衣，再把它带走");
    expect(culture).toContain("不真实付款");
  });
  it("两个新页面都服从绑定驾驶与待恢复锁止", () => {
    for (const page of ["shop", "gratitude"] as const) {
      const initial = initialState();
      const driving = phone(page, { ...initial, bound: true, vehicle: "driving", resumeNeeded: true });
      expect(driving).toContain("先专注路上");
      expect(driving).not.toContain("把喜欢的车衣带走");
      expect(driving).not.toContain("一次帮忙，一句谢谢");
      const pending = phone(page, { ...initial, bound: true, vehicle: "parked", resumeNeeded: true });
      expect(pending).toContain("停稳后，主动继续");
    }
  });
  it("credits初态不是历史贡献，消费与赠礼分账", () => {
    const html = phone("credits");
    expect(html).toContain("演示启动额度");
    expect(html).toContain("不是助人所得，也不是历史贡献记录");
    expect(html).toContain("消费订单和贡献经历另行记录");
    expect(html).not.toContain("一起做过小事的感谢");
  });
});
