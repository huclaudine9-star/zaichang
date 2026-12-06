import { canSee } from "./cards";
import { scopeContains } from "./geo";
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
  { id: "jumpstarter", title: "应急启动电源" },
  { id: "pump", title: "充气泵" },
  { id: "jack", title: "千斤顶与换胎工具" },
] as const;

export type ResourceCategory = (typeof resourceCategories)[number]["id"];
export const resourceProviderIds = [
  "camp-host",
  "family-host",
  "park-volunteer",
  "park-medical",
  "park-service",
  "snow-host",
  "xuhui-host",
  "pudong-host",
] as const;
export type ResourceProviderId = (typeof resourceProviderIds)[number];
export type ResourceUnit = "台" | "套" | "箱" | "瓶";
export type ResourceAssistance = "borrow" | "deliver" | "assist";
export const ordinaryToolCategories: readonly ResourceCategory[] = [
  "jumpstarter",
  "pump",
  "jack",
];

export type ResourceEntry = {
  id: string;
  title: string;
  category: ResourceCategory;
  target: ResourceProviderId;
  /** Fictional registration location, independent of the selected search scope. */
  place: string;
  quantity: number;
  unit: ResourceUnit;
  amount: string;
  returnable: boolean;
  assistanceOptions: ResourceAssistance[];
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

type ResourceDefinition = Omit<
  ResourceEntry,
  | "id"
  | "target"
  | "place"
  | "quantity"
  | "amount"
  | "returnable"
  | "assistanceOptions"
>;
const definitions: Record<ResourceCategory, ResourceDefinition> = {
  aed: {
    title: "AED",
    category: "aed",
    unit: "台",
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
    unit: "台",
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
    unit: "台",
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
    unit: "套",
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
    unit: "箱",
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
    unit: "套",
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
    unit: "瓶",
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
    unit: "套",
    offer: "只询问物资借取，不代表持有人参与救援",
    condition: "压力、有效期、照明电量与物资完好性待核对",
    safety: "只提供物资借取，不分派火场行动；发现火情立即报警并撤离危险区域。",
    equipment: ["干粉灭火器", "应急照明"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "只借取物资，不分派火场行动",
  },
  jumpstarter: {
    title: "应急启动电源",
    category: "jumpstarter",
    unit: "台",
    offer: "可询问只借工具、带到车旁或到场协助；须由提供者当次确认",
    condition: "先核对车辆电压、启动电源电量、夹具极性及车辆手册要求",
    safety:
      "12V 应急启动设备独立于 220V 供电，不混用接口；不承诺启动成功或适用于所有车辆。",
    equipment: ["应急启动电源"],
    verification: "适配未验证",
    mode: "borrow",
    requestScope: "核对 12V 启动适配、协助方式与归还计划，不承诺启动成功",
  },
  pump: {
    title: "充气泵",
    category: "pump",
    unit: "台",
    offer: "可询问只借工具、带到车旁或到场协助；须由提供者当次确认",
    condition: "轮胎状况、气嘴接口、目标胎压、电源及设备状态待核对",
    safety:
      "按车辆手册核对胎压；轮胎破损或异常不继续充气，不把充气等同于修复。",
    equipment: ["充气泵"],
    verification: "待当次核对",
    mode: "borrow",
    requestScope: "核对工具适配、协助方式与归还计划，不承诺修复轮胎",
  },
  jack: {
    title: "千斤顶与换胎工具",
    category: "jack",
    unit: "套",
    offer: "可询问只借工具、带到车旁或到场协助；须由提供者当次确认",
    condition: "先确认有可用备胎，并核对承载能力、车辆支撑点、扳手与配套工具",
    safety:
      "先安全驻车并核对地面及车辆手册；不可进入仅由千斤顶支撑的车底，不承诺完成换胎。",
    equipment: ["千斤顶", "扳手", "止轮器"],
    verification: "适配未验证",
    mode: "borrow",
    requestScope: "先核对备胎、承载与支撑点、扳手，再确认协助方式与归还计划",
  },
};

function amount(
  category: ResourceCategory,
  quantity: number,
  unit: ResourceUnit
) {
  const registered = `样例登记 ${quantity} ${unit}`;
  if (category === "water-rescue")
    return `${registered} · 每套救生绳 1 组 + 救生圈 1 个`;
  if (category === "fire-rescue")
    return `${registered} · 每套干粉灭火器 1 具 + 应急照明 1 个`;
  if (category === "first-aid") return `${registered} · 箱内耗材待核对`;
  if (category === "power") return `${registered} · 不代表可用输出`;
  if (category === "oxygen") return `${registered} · 余量未确认`;
  if (category === "jumpstarter")
    return `${registered} · 12V 启动设备，独立于 220V 供电`;
  return registered;
}

type ProviderRegistration = {
  place: string;
  categories: readonly ResourceCategory[];
  quantities: readonly number[];
};
const registrations: Record<ResourceProviderId, ProviderRegistration> = {
  "camp-host": {
    place: "漕河泾公园",
    categories: [
      "oximeter",
      "water-rescue",
      "first-aid",
      "fire-rescue",
      "power",
    ],
    quantities: [2, 1, 1, 2, 1],
  },
  "family-host": {
    place: "漕河泾公园",
    categories: ["aed", "monitor", "oxygen", "first-aid", "power"],
    quantities: [1, 1, 2, 2, 1],
  },
  "park-volunteer": {
    place: "漕河泾公园",
    categories: ["aed", "oximeter", "water-rescue", "first-aid", "fire-rescue"],
    quantities: [1, 3, 2, 2, 1],
  },
  "park-medical": {
    place: "漕河泾公园",
    categories: ["aed", "oximeter", "monitor", "oxygen", "first-aid"],
    quantities: [2, 2, 1, 3, 2],
  },
  "park-service": {
    place: "漕河泾公园",
    categories: ["water-rescue", "fire-rescue", "power", "oxygen", "monitor"],
    quantities: [1, 2, 2, 1, 1],
  },
  "snow-host": {
    place: "上海市 · 徐汇",
    categories: ["aed", "first-aid", "water-rescue", "oximeter", "power"],
    quantities: [1, 1, 1, 2, 1],
  },
  "xuhui-host": {
    place: "上海市 · 徐汇",
    categories: ["aed", "monitor", "oxygen", "first-aid", "oximeter"],
    quantities: [1, 1, 2, 2, 1],
  },
  "pudong-host": {
    place: "上海市 · 浦东",
    categories: ["aed", "fire-rescue", "water-rescue", "first-aid", "power"],
    quantities: [2, 1, 2, 3, 2],
  },
};

/** Fictional public registrations; never inventory, dispatch or medical evidence. */
export const resourceCatalog: readonly ResourceEntry[] =
  resourceProviderIds.flatMap(target => {
    const registration = registrations[target];
    const tools =
      target === "park-medical"
        ? []
        : ordinaryToolCategories.filter(
            category => target !== "family-host" || category !== "jack"
          );
    const categories = [...registration.categories, ...tools];
    return categories.map((category, index) => {
      const definition = definitions[category];
      const quantity = registration.quantities[index] ?? (index % 2) + 1;
      const campFirstAid = target === "camp-host" && category === "first-aid";
      return {
        ...definition,
        id: `${target}-${category}`,
        target,
        place: registration.place,
        quantity,
        returnable: category !== "first-aid",
        assistanceOptions: ordinaryToolCategories.includes(category)
          ? (["borrow", "deliver", "assist"] as ResourceAssistance[])
          : (["borrow", "deliver"] as ResourceAssistance[]),
        amount: campFirstAid
          ? `${amount(category, quantity, definition.unit)} · 敷料 2 包 · 医用手套 2 副`
          : amount(category, quantity, definition.unit),
        equipment: campFirstAid
          ? ["急救药箱", "敷料", "医用手套"]
          : definition.equipment,
      };
    });
  });

/** Exact public sample equipment labels needed to keep the catalog aligned. */
export const expectedResourceEquipment = Object.fromEntries(
  resourceProviderIds.map(target => [
    target,
    [
      ...new Set(
        resourceCatalog
          .filter(item => item.target === target)
          .flatMap(item => item.equipment)
      ),
    ],
  ])
) as Record<ResourceProviderId, string[]>;

export function getVisibleResources(state: DemoState): ResourceEntry[] {
  return resourceCatalog.filter(resource => {
    if (!scopeContains(resource.place, state.place)) return false;
    const spot = getSpot(state, resource.target);
    // Public card, public location and independent resource permission are required.
    // Never inspect the private owner card/profile or infer equipment from a theme.
    if (
      !spot ||
      !canSee(spot.card.carVisibility, "nearby", false) ||
      !spot.locationPublic ||
      !scopeContains(spot.place, state.place) ||
      !spot.resourceOpen ||
      !requestAllowed(state, resource.target, "resource")
    ) {
      return false;
    }
    return resource.equipment.every(item => spot.card.equipment.includes(item));
  });
}
