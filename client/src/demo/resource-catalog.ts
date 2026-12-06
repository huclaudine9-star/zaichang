import { canSee } from "./cards";
import type { DemoState } from "./model";
import { getSpot, requestAllowed } from "./nearby";

export const resourceCategories = [
  { id: "aed", title: "AED" },
  { id: "oximeter", title: "血氧仪" },
  { id: "monitor", title: "心电监护仪" },
  { id: "water-rescue", title: "紧急溺水救援设备" },
  { id: "first-aid", title: "急救药箱" },
  { id: "power", title: "220V供电" },
  { id: "oxygen", title: "便携氧气瓶" },
  { id: "fire-rescue", title: "火灾救援装备" },
] as const;

export type ResourceCategory = (typeof resourceCategories)[number]["id"];
export type ResourceProviderId = "camp-host" | "family-host" | "snow-host";
export const resourceProviderIds: readonly ResourceProviderId[] = [
  "camp-host",
  "family-host",
  "snow-host",
];

export type ResourceEntry = {
  id: string;
  title: string;
  category: ResourceCategory;
  target: ResourceProviderId;
  place: "湖畔公园" | "城市驿站";
  amount: string;
  offer: string;
  condition: string;
  safety: string;
  /** Public card equipment labels, not private owner/profile fields. */
  equipment: readonly string[];
  /** Registration never means that the item is currently usable. */
  verification: "待当次核对" | "适配未验证";
  mode: "borrow" | "verify";
  /** Included in the existing CarActions resource request, not a new protocol. */
  requestScope: string;
};

type ResourceDefinition = Omit<ResourceEntry, "id" | "target" | "place">;
const definitions: Record<ResourceCategory, ResourceDefinition> = {
  aed: {
    title: "AED",
    category: "aed",
    amount: "登记 1 台",
    offer: "持有人核对在位后取出；取送方式当次确认",
    condition: "自检、电池、电极片有效期与可取位置待核对",
    safety: "紧急施救不等 App；由旁人并行查找设备，遵循急救调度与设备提示。",
    equipment: ["AED"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "只核对设备与取送，不等待匹配",
  },
  oximeter: {
    title: "血氧仪",
    category: "oximeter",
    amount: "登记 1 台",
    offer: "询问短时借用；持有人确认后当面交接",
    condition: "电量、清洁、探头与测量条件待核对",
    safety: "设备读数不等于诊断，不能据此延误呼救或就医。",
    equipment: ["血氧仪"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "仅设备借取，不提供诊断",
  },
  monitor: {
    title: "心电监护仪",
    category: "monitor",
    amount: "登记 1 台",
    offer: "先联系持有人核对设备及专业使用条件",
    condition: "维护、电量、导联与配套耗材待核对",
    safety: "只登记设备，不提供诊断；须由符合要求的专业人员操作。",
    equipment: ["心电监护仪"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "核对设备借取与专业使用条件",
  },
  "water-rescue": {
    title: "紧急溺水救援设备",
    category: "water-rescue",
    amount: "救生绳 1 组 · 救生圈 1 个",
    offer: "只询问物资借取；由持有人确认交接位置",
    condition: "绳体、救生圈完好性与取用条件待核对",
    safety: "只提供物资借取，不分派涉水行动；立即呼救，不组织下水或等待 App。",
    equipment: ["救生绳", "救生圈"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "只借取物资，不分派涉水行动",
  },
  "first-aid": {
    title: "急救药箱",
    category: "first-aid",
    amount: "登记 1 箱 · 箱内耗材待核对",
    offer: "持有人取出，或当次确认由指定的人取送",
    condition: "耗材清单、包装、有效期与储存状况待核对",
    safety: "物资借取不代表医疗资格，不推荐用药；不让施救者等待查询。",
    equipment: ["急救药箱"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "核对箱内物资与取送，不提供用药建议",
  },
  power: {
    title: "220V供电",
    category: "power",
    amount: "登记电源 1 套 · 不代表可用输出",
    offer: "仅联系核对；设备组合未验证前不承诺取用",
    condition: "电源—接口—用电设备组合与场所安全待核对",
    safety: "不承诺适配、功率或充电时长；不默认医疗设备、轮椅或密闭车库适用。",
    equipment: ["220V 电源"],
    verification: "适配未验证",
    mode: "verify",
    requestScope: "仅核对，不承诺供电适配或取用",
  },
  oxygen: {
    title: "便携氧气瓶",
    category: "oxygen",
    amount: "登记 1 瓶 · 余量未确认",
    offer: "先核对物资状态、接口与专业使用条件",
    condition: "瓶体、检验有效期、压力与配套接口待核对",
    safety: "只登记物资，不指导自行吸氧；使用须符合专业要求，远离火源。",
    equipment: ["便携氧气瓶"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "核对物资借取与专业使用条件",
  },
  "fire-rescue": {
    title: "火灾救援装备",
    category: "fire-rescue",
    amount: "干粉灭火器 1 具 · 应急照明 1 个",
    offer: "只询问物资借取，不代表持有人参与救援",
    condition: "压力、有效期、照明电量与物资完好性待核对",
    safety: "只提供物资借取，不分派火场行动；发现火情立即报警并撤离危险区域。",
    equipment: ["干粉灭火器", "应急照明"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "只借取物资，不分派火场行动",
  },
};

function entry(
  target: ResourceProviderId,
  place: ResourceEntry["place"],
  category: ResourceCategory,
  overrides: Partial<ResourceDefinition> = {}
): ResourceEntry {
  return {
    ...definitions[category],
    ...overrides,
    id: `${target}-${category}`,
    target,
    place,
  };
}

/** Fictional public registrations; never inventory, dispatch or medical evidence. */
export const resourceCatalog: readonly ResourceEntry[] = [
  entry("family-host", "湖畔公园", "aed"),
  entry("camp-host", "湖畔公园", "oximeter"),
  entry("family-host", "湖畔公园", "monitor"),
  entry("camp-host", "湖畔公园", "water-rescue"),
  entry("camp-host", "湖畔公园", "first-aid", {
    amount: "药箱 1 箱 · 敷料 2 包 · 医用手套 2 副",
    equipment: ["急救药箱", "敷料", "医用手套"],
  }),
  entry("family-host", "湖畔公园", "power"),
  entry("family-host", "湖畔公园", "oxygen"),
  entry("camp-host", "湖畔公园", "fire-rescue"),
  entry("family-host", "湖畔公园", "first-aid"),
  entry("snow-host", "城市驿站", "aed"),
  entry("snow-host", "城市驿站", "first-aid"),
  entry("snow-host", "城市驿站", "water-rescue", {
    amount: "救生绳 1 组 · 未登记救生圈",
    condition: "绳体完好性、维护与交接位置待核对",
    equipment: ["救生绳"],
  }),
];

/** Exact public sample equipment labels needed to keep the catalog aligned. */
export const expectedResourceEquipment: Record<ResourceProviderId, string[]> = {
  "camp-host": [],
  "family-host": [],
  "snow-host": [],
};
for (const resource of resourceCatalog) {
  for (const equipment of resource.equipment) {
    if (!expectedResourceEquipment[resource.target].includes(equipment)) {
      expectedResourceEquipment[resource.target].push(equipment);
    }
  }
}

export function getVisibleResources(state: DemoState): ResourceEntry[] {
  return resourceCatalog.filter(resource => {
    if (resource.place !== state.place) return false;
    const spot = getSpot(state, resource.target);
    // Check the public card scope before reading any equipment or public alias.
    if (
      !spot ||
      !canSee(spot.card.carVisibility, "nearby", false) ||
      spot.place !== state.place ||
      !spot.resourceOpen ||
      !requestAllowed(state, resource.target, "resource")
    ) {
      return false;
    }
    return resource.equipment.every(item => spot.card.equipment.includes(item));
  });
}
