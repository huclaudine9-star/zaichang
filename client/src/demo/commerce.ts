import { skins } from "./cards";
import type { DemoState } from "./model";

export type DigitalRight = "wrap" | "stickers";
export type CommerceProduct = {
  id: string;
  themeId: string;
  label: string;
  kind: "wrap" | "stickers" | "bundle";
  priceCents: number;
  rights: DigitalRight[];
  stickerText: string;
};
/** Only non-character style candidates enter this price rehearsal. No licence is asserted. */
export const commerceThemes = ["蓝焰竞速", "薄荷海游", "像素玩家"] as const;
const styleCandidates = [
  { themeId: "蓝焰竞速", slug: "blue-flame", stickerText: "蓝色心情，慢慢开" },
  { themeId: "薄荷海游", slug: "mint-sea", stickerText: "下一站，吹吹海风" },
  {
    themeId: "像素玩家",
    slug: "pixel-player",
    stickerText: "今日任务：平安到达",
  },
];
export const commerceCatalog: CommerceProduct[] = styleCandidates.flatMap(
  theme => [
    {
      id: `${theme.slug}-wrap`,
      themeId: theme.themeId,
      label: `${theme.themeId}数字车衣`,
      kind: "wrap" as const,
      priceCents: 2900,
      rights: ["wrap" as const],
      stickerText: theme.stickerText,
    },
    {
      id: `${theme.slug}-stickers`,
      themeId: theme.themeId,
      label: `${theme.themeId}原创风格车贴包`,
      kind: "stickers" as const,
      priceCents: 990,
      rights: ["stickers" as const],
      stickerText: theme.stickerText,
    },
    {
      id: `${theme.slug}-bundle`,
      themeId: theme.themeId,
      label: `${theme.themeId}车衣＋配套车贴`,
      kind: "bundle" as const,
      priceCents: 5900,
      rights: ["wrap" as const, "stickers" as const],
      stickerText: theme.stickerText,
    },
  ]
);
export type DigitalOrder = {
  id: string;
  productId: string;
  themeId: string;
  label: string;
  priceCents: number;
  rights: DigitalRight[];
  status: "simulated";
};
export type OfflinePlan = {
  id: string;
  title: string;
  area: string;
  models: readonly string[];
  material: string;
  scope: string;
  duration: string;
  designCents: number;
  materialCents: number;
  laborCents: number;
  aftercare: string;
};
export const offlineModels = ["紧凑型 SUV", "旅行轿车", "家庭 MPV"] as const;
export const offlineSlots = ["2026-12-12 10:00", "2026-12-13 14:00"] as const;
export const offlinePlans: OfflinePlan[] = [
  {
    id: "sh-xuhui-partial",
    title: "徐汇局部图案方案（虚构）",
    area: "上海市 · 徐汇区",
    models: offlineModels,
    material: "示例可移除喷绘车贴膜；品牌、耐候与车漆适配待核实",
    scope: "局部：两侧车门图案，不含车顶和车窗",
    duration: "设计适配约2日，示例施工半日；不代表可用档期",
    designCents: 30000,
    materialCents: 60000,
    laborCents: 40000,
    aftercare:
      "设计方核对图案与制作授权；施工方核对车漆、边缘处理与返工范围。示例7日检查，实际质保/退款须另行书面确认。",
  },
  {
    id: "sh-pudong-full",
    title: "浦东全车风格方案（虚构）",
    area: "上海市 · 浦东新区",
    models: offlineModels,
    material: "示例喷绘改色膜；品牌、寿命与移除风险待核实",
    scope: "全车外观覆盖，不含玻璃、车灯及车内饰",
    duration: "设计适配约3日，示例施工2日；车辆验收时间待核对",
    designCents: 60000,
    materialCents: 240000,
    laborCents: 160000,
    aftercare:
      "设计方负责设计适配；施工方确认包边、起翘、移除风险及返工责任。示例30日复查，实际质保/退款与外观变更要求另行核实。",
  },
];
export type OfflineRequest = {
  id: string;
  themeId: string;
  planId: string;
  vehicleModel: string;
  preferredTime: string;
  referenceCents: number;
  status: "requested" | "cancelled";
};
export type ServiceIntent = {
  id: string;
  activityId: "christmas";
  priceCents: number;
  persons: 1;
  status: "requested" | "cancelled";
};
export type CommerceState = {
  selectedTheme: string;
  orders: DigitalOrder[];
  entitlements: string[];
  offlineRequests: OfflineRequest[];
  serviceIntents: ServiceIntent[];
};
export function initialCommerceState(): CommerceState {
  return {
    selectedTheme: "蓝焰竞速",
    orders: [],
    entitlements: [],
    offlineRequests: [],
    serviceIntents: [],
  };
}
export type CommerceAction =
  | { type: "commerce-select"; themeId: string }
  | {
      type: "commerce-purchase";
      productId: string;
      priceCents: number;
      consent: boolean;
    }
  | { type: "commerce-apply-sticker"; productId: string }
  | {
      type: "commerce-offline-request";
      themeId: string;
      planId: string;
      vehicleModel: string;
      preferredTime: string;
      consent: boolean;
    }
  | { type: "commerce-offline-cancel"; id: string }
  | {
      type: "commerce-service-request";
      activityId: string;
      priceCents: number;
      consent: boolean;
    }
  | { type: "commerce-service-cancel"; id: string };

export function commerceLocked(
  state: Pick<DemoState, "vehicle" | "resumeNeeded">
): boolean {
  return state.vehicle !== "parked" || state.resumeNeeded;
}
export function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) return "—";
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  return fraction === 0
    ? String(whole)
    : `${whole}.${String(fraction).padStart(2, "0").replace(/0$/, "")}`;
}
export function getCommerceProduct(id: string) {
  return commerceCatalog.find(product => product.id === id);
}
export function isPaidTheme(themeId: string) {
  return commerceThemes.some(theme => theme === themeId);
}
export function hasDigitalRight(
  state: DemoState,
  themeId: string,
  right: DigitalRight
) {
  return state.commerce.entitlements.includes(`${themeId}:${right}`);
}
export function canApplyTheme(state: DemoState, themeId: string) {
  return (
    !commerceLocked(state) &&
    skins.some(theme => theme.id === themeId) &&
    (!isPaidTheme(themeId) || hasDigitalRight(state, themeId, "wrap"))
  );
}
export const canApplyDigitalTheme = canApplyTheme;
export function canPurchaseProduct(state: DemoState, product: CommerceProduct) {
  return (
    !commerceLocked(state) &&
    !state.commerce.orders.some(order => order.productId === product.id) &&
    !product.rights.some(right =>
      hasDigitalRight(state, product.themeId, right)
    )
  );
}
export function offlineReferenceCents(plan: OfflinePlan) {
  return plan.designCents + plan.materialCents + plan.laborCents;
}
/** Only commerce changes, except the separately explicit sticker application. Never charges credits. */
export function reduceCommerceAction(
  state: DemoState,
  action: CommerceAction
): DemoState {
  if (commerceLocked(state)) return state;
  const current = state.commerce;
  const update = (commerce: CommerceState): DemoState => ({
    ...state,
    commerce,
  });
  if (action.type === "commerce-select") {
    if (
      !skins.some(theme => theme.id === action.themeId) ||
      current.selectedTheme === action.themeId
    )
      return state;
    return update({ ...current, selectedTheme: action.themeId });
  }
  if (action.type === "commerce-purchase") {
    const product = getCommerceProduct(action.productId);
    if (
      !product ||
      action.consent !== true ||
      action.priceCents !== product.priceCents ||
      !canPurchaseProduct(state, product)
    )
      return state;
    const order: DigitalOrder = {
      id: `demo-order-${current.orders.length + 1}`,
      productId: product.id,
      themeId: product.themeId,
      label: product.label,
      priceCents: product.priceCents,
      rights: [...product.rights],
      status: "simulated",
    };
    return update({
      ...current,
      orders: [...current.orders, order],
      entitlements: [
        ...current.entitlements,
        ...product.rights.map(right => `${product.themeId}:${right}`),
      ],
    });
  }
  if (action.type === "commerce-apply-sticker") {
    const product = getCommerceProduct(action.productId);
    if (
      !product ||
      !product.rights.includes("stickers") ||
      !hasDigitalRight(state, product.themeId, "stickers") ||
      state.drivingSticker === product.stickerText
    )
      return state;
    return { ...state, drivingSticker: product.stickerText };
  }
  if (action.type === "commerce-offline-request") {
    const plan = offlinePlans.find(item => item.id === action.planId);
    if (
      !isPaidTheme(action.themeId) ||
      !plan ||
      action.consent !== true ||
      !plan.models.includes(action.vehicleModel) ||
      !offlineSlots.some(slot => slot === action.preferredTime)
    )
      return state;
    if (
      current.offlineRequests.some(
        item =>
          item.themeId === action.themeId &&
          item.planId === plan.id &&
          item.status === "requested"
      )
    )
      return state;
    const request: OfflineRequest = {
      id: `demo-offline-${current.offlineRequests.length + 1}`,
      themeId: action.themeId,
      planId: plan.id,
      vehicleModel: action.vehicleModel,
      preferredTime: action.preferredTime,
      referenceCents: offlineReferenceCents(plan),
      status: "requested",
    };
    return update({
      ...current,
      offlineRequests: [...current.offlineRequests, request],
    });
  }
  if (action.type === "commerce-offline-cancel") {
    if (
      !current.offlineRequests.some(
        item => item.id === action.id && item.status === "requested"
      )
    )
      return state;
    return update({
      ...current,
      offlineRequests: current.offlineRequests.map(item =>
        item.id === action.id ? { ...item, status: "cancelled" } : item
      ),
    });
  }
  if (action.type === "commerce-service-request") {
    if (
      action.activityId !== "christmas" ||
      action.priceCents !== 4900 ||
      action.consent !== true ||
      current.serviceIntents.some(
        item => item.activityId === "christmas" && item.status === "requested"
      )
    )
      return state;
    const intent: ServiceIntent = {
      id: `demo-service-${current.serviceIntents.length + 1}`,
      activityId: "christmas",
      priceCents: 4900,
      persons: 1,
      status: "requested",
    };
    return update({
      ...current,
      serviceIntents: [...current.serviceIntents, intent],
    });
  }
  if (action.type === "commerce-service-cancel") {
    if (
      !current.serviceIntents.some(
        item => item.id === action.id && item.status === "requested"
      )
    )
      return state;
    return update({
      ...current,
      serviceIntents: current.serviceIntents.map(item =>
        item.id === action.id ? { ...item, status: "cancelled" } : item
      ),
    });
  }
  return state;
}
