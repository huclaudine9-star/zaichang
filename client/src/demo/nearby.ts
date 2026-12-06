import { scopeContains } from "./geo";
import type { DemoState } from "./model";
import { getOwnCard, sampleCards, type CardIdentity } from "./cards";

export type Presence =
  | "愿意聊车"
  | "安静在场"
  | "行程紧张，暂不互动"
  | "需要普通帮助";
export type ResourceState =
  | "未开放"
  | "已登记"
  | "设备在位"
  | "愿意响应"
  | "已确认可取"
  | "已确认运送";
export type Assistance = "borrow" | "deliver" | "assist";
export const assistanceLabels: Record<Assistance, string> = {
  borrow: "借工具",
  deliver: "带到车旁",
  assist: "到场协助",
};
type ResourceMetadata = {
  resourceId?: string;
  resourceStock?: number;
  resourceUnits?: number;
  returnable?: boolean;
  assistance?: Assistance;
  returnPlan?: string;
  loanState?: "out" | "return-declared" | "returned";
  problemResult?: "resolved" | "unresolved" | "unknown";
};
export type NearRequest = ResourceMetadata & {
  id: string;
  target: string;
  sender: string;
  kind: "chat" | "move" | "resource";
  topic: string;
  status:
    | "submitted"
    | "accepted"
    | "declined"
    | "handling"
    | "ready"
    | "delivering"
    | "resolved";
  messages: { author: string; text: string }[];
};
export type CreditGift = {
  id: string;
  target: string;
  amount: number;
  reason: string;
};
export type NearAction =
  | { type: "near-like"; target: string }
  | { type: "near-gift"; target: string; reason: string; id: string }
  | ({
      type: "near-request";
      target: string;
      kind: NearRequest["kind"];
      topic: string;
    } & ResourceMetadata)
  | {
      type: "near-progress";
      id: string;
      status: NearRequest["status"];
      actor: string;
    }
  | {
      type: "near-return";
      id: string;
      actor: string;
      stage: "return-declared" | "returned";
    }
  | {
      type: "near-outcome";
      id: string;
      actor: string;
      result: NonNullable<NearRequest["problemResult"]>;
    }
  | { type: "near-message"; id: string; actor: string; text: string }
  | { type: "driver"; value: "self" | "guest" };

export type ParkingSpot = {
  card: CardIdentity;
  place: string;
  zone: string;
  slot: string;
  x: number;
  y: number;
  presence: Presence;
  presencePublic: boolean;
  locationPublic: boolean;
  chatOpen: boolean;
  toolsOpen: boolean;
  resourceOpen: boolean;
  resourceState: ResourceState;
};
const samples = [
  {
    id: "camp-host",
    place: "漕河泾公园",
    zone: "A区·入口侧",
    slot: "A-12",
    x: 28,
    y: 32,
    presence: "愿意聊车" as Presence,
    chatOpen: true,
    toolsOpen: true,
    resourceOpen: true,
    resourceState: "已登记" as ResourceState,
  },
  {
    id: "family-host",
    place: "漕河泾公园",
    zone: "A区·步道侧",
    slot: "A-18",
    x: 70,
    y: 35,
    presence: "安静在场" as Presence,
    chatOpen: false,
    toolsOpen: true,
    resourceOpen: true,
    resourceState: "已登记" as ResourceState,
  },
  {
    id: "snow-host",
    place: "上海市 · 徐汇共享点（示例）",
    zone: "B区·公共露台侧",
    slot: "B-06",
    x: 68,
    y: 65,
    presence: "愿意聊车" as Presence,
    chatOpen: true,
    toolsOpen: true,
    resourceOpen: true,
    resourceState: "已登记" as ResourceState,
  },
];
for (const [id, place, zone, slot] of [
  ["park-volunteer", "漕河泾公园", "公园周边 · 邻里取送点（示例）", "P-01"],
  ["park-medical", "漕河泾公园", "公园周边 · 设备交接点（示例）", "P-02"],
  ["park-service", "漕河泾公园", "公园周边 · 工具取送点（示例）", "P-03"],
  [
    "xuhui-host",
    "上海市 · 徐汇共享点（示例）",
    "徐汇 · 公共交接点（示例）",
    "X-01",
  ],
  [
    "pudong-host",
    "上海市 · 浦东共享点（示例）",
    "浦东 · 公共交接点（示例）",
    "D-01",
  ],
])
  samples.push({
    id,
    place,
    zone,
    slot,
    x: 45,
    y: 50,
    presence: "安静在场" as Presence,
    chatOpen: false,
    toolsOpen: true,
    resourceOpen: true,
    resourceState: "已登记" as ResourceState,
  });
export const receiverOptions = [
  { id: "self", label: "本人 · 本车接收人" },
  { id: "guest", label: "另一驾驶者 · 本车工具接收人" },
  { id: "camp-host", label: "阿岚 · Chiikawa 痛车（示例）" },
  { id: "family-host", label: "林林 · Hello Kitty 痛车（示例）" },
  { id: "snow-host", label: "木一 · 海岸线主题车（示例）" },
  ...samples
    .filter(
      spot => !["camp-host", "family-host", "snow-host"].includes(spot.id)
    )
    .map(spot => ({
      id: spot.id,
      label: `${sampleCards.find(card => card.id === spot.id)?.carAlias}（示例）`,
    })),
];
export function getSpot(s: DemoState, id: string): ParkingSpot | undefined {
  if (id === "self")
    return {
      card: getOwnCard(s),
      place: s.place,
      zone: "我的已确认区位",
      slot: "A-08",
      x: 45,
      y: 73,
      presence: s.nearbyPresence,
      presencePublic: s.presencePublic,
      locationPublic: s.locationPublic,
      chatOpen: s.chatOptIn,
      toolsOpen: s.toolsOptIn,
      resourceOpen: s.resourceOptIn,
      resourceState: s.resourceState,
    };
  const meta = samples.find(x => x.id === id);
  const card = sampleCards.find(
    x => x.id === id && x.carVisibility === "授权公开"
  );
  return meta && card
    ? { ...meta, card, presencePublic: true, locationPublic: true }
    : undefined;
}
export function parkingCards(s: DemoState): ParkingSpot[] {
  const spots = samples
    .map(x => getSpot(s, x.id))
    .filter((x): x is ParkingSpot => Boolean(x));
  const own = getSpot(s, "self");
  return [
    ...spots.filter(x => scopeContains(x.place, s.place) && x.locationPublic),
    ...(own && s.myCarConfirmed ? [own] : []),
  ];
}
export function requestAllowed(
  s: DemoState,
  id: string,
  kind: NearRequest["kind"]
): boolean {
  const spot = getSpot(s, id);
  if (!spot || id === "self") return false;
  return kind === "chat"
    ? spot.chatOpen
    : kind === "move"
      ? spot.toolsOpen
      : spot.resourceOpen;
}
export function actorName(s: DemoState, id: string): string {
  if (id === "self")
    return s.profileVisibility === "授权公开" ? s.nickname : "本次参与者";
  if (id === "guest") return "另一授权接收人";
  return sampleCards.find(card => card.id === id)?.carAlias ?? "示例接收人";
}
export function receiverFor(s: DemoState, r: NearRequest): string {
  return r.target === "self"
    ? r.kind === "chat"
      ? s.driverId
      : r.kind === "move"
        ? s.toolReceiver
        : s.resourceHolder
    : r.target;
}
export const requestStatus: Record<NearRequest["status"], string> = {
  submitted: "已提交 · 等待对方",
  accepted: "接收人已确认",
  declined: "对方暂不接受",
  handling: "对方声明正在处理",
  ready: "持有人确认可取",
  delivering: "持有人确认运送",
  resolved: "请求者已核实解决",
};
export function requestStatusLabel(request: NearRequest): string {
  if (request.status === "resolved") {
    if (request.kind === "resource") return "请求者已确认收到资源";
    if (request.kind === "chat") return "本次话题已关闭";
  }
  return requestStatus[request.status];
}
const phoneLocked = (s: DemoState) =>
  s.bound && (s.vehicle !== "parked" || s.resumeNeeded);
const receiverLocked = (s: DemoState) =>
  s.vehicle !== "parked" || s.resumeNeeded;
const validQuantity = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n > 0;

/** Delivery consumes stock; a declaration alone never returns a tool to stock. */
export function getResourceAvailability(
  state: DemoState,
  resourceId: string,
  stock: number,
  returnable: boolean
): number {
  if (!validQuantity(stock) || !resourceId) return 0;
  const used = state.nearRequests.reduce((sum, request) => {
    if (
      request.kind !== "resource" ||
      request.resourceId !== resourceId ||
      request.status !== "resolved" ||
      (returnable && request.loanState === "returned")
    )
      return sum;
    const units = request.resourceUnits ?? 1;
    return sum + (validQuantity(units) ? units : 1);
  }, 0);
  return Math.max(0, stock - used);
}

export function reduceNearAction(s: DemoState, a: NearAction): DemoState {
  if (a.type === "driver")
    return s.driverId === a.value
      ? s
      : {
          ...s,
          driverId: a.value,
          nearbyPresence: "安静在场",
          presencePublic: false,
          stickerPublic: false,
          locationPublic: false,
          discoverable: false,
          chatOptIn: false,
        };
  if (a.type === "near-like") {
    if (
      phoneLocked(s) ||
      a.target === "self" ||
      !getSpot(s, a.target) ||
      s.likedCars.includes(a.target)
    )
      return s;
    return { ...s, likedCars: [...s.likedCars, a.target] };
  }
  if (a.type === "near-gift") {
    if (
      phoneLocked(s) ||
      a.target === "self" ||
      !getSpot(s, a.target) ||
      s.credits < 1 ||
      !a.reason.trim() ||
      s.creditGifts.some(x => x.id === a.id || x.target === a.target)
    )
      return s;
    return {
      ...s,
      credits: s.credits - 1,
      creditGifts: [
        ...s.creditGifts,
        {
          id: a.id,
          target: a.target,
          amount: 1,
          reason: a.reason.trim().slice(0, 80),
        },
      ],
      receivedCredits: {
        ...s.receivedCredits,
        [a.target]: (s.receivedCredits[a.target] ?? 0) + 1,
      },
    };
  }
  if (a.type === "near-request") {
    const hasMetadata = [
      a.resourceId,
      a.resourceStock,
      a.resourceUnits,
      a.returnable,
      a.assistance,
      a.returnPlan,
      a.loanState,
      a.problemResult,
    ].some(value => value !== undefined);
    const units = a.resourceUnits ?? 1;
    const returnable = a.returnable ?? true;
    if (hasMetadata) {
      const existing = s.nearRequests.find(x => x.resourceId === a.resourceId);
      if (
        receiverLocked(s) ||
        a.kind !== "resource" ||
        typeof a.resourceId !== "string" ||
        !a.resourceId.startsWith(`${a.target}-`) ||
        a.resourceId.length <= a.target.length + 1 ||
        !validQuantity(a.resourceStock) ||
        !validQuantity(units) ||
        typeof returnable !== "boolean" ||
        (a.assistance !== undefined &&
          !["borrow", "deliver", "assist"].includes(a.assistance)) ||
        (returnable && !a.returnPlan?.trim()) ||
        a.loanState !== undefined ||
        (a.problemResult !== undefined && a.problemResult !== "unknown") ||
        (existing &&
          (existing.resourceStock !== a.resourceStock ||
            existing.returnable !== returnable)) ||
        getResourceAvailability(s, a.resourceId, a.resourceStock, returnable) <
          units
      )
        return s;
    }
    if (
      phoneLocked(s) ||
      !requestAllowed(s, a.target, a.kind) ||
      !a.topic.trim() ||
      s.nearRequests.some(
        x =>
          x.target === a.target &&
          x.kind === a.kind &&
          (!hasMetadata || !x.resourceId || x.resourceId === a.resourceId) &&
          !["declined", "resolved"].includes(x.status)
      )
    )
      return s;
    return {
      ...s,
      nearRequests: [
        ...s.nearRequests,
        {
          id: `near-${s.nearRequests.length + 1}`,
          sender: "self",
          target: a.target,
          kind: a.kind,
          topic: a.topic.trim().slice(0, 160),
          status: "submitted",
          messages: [],
          ...(hasMetadata
            ? {
                resourceId: a.resourceId,
                resourceStock: a.resourceStock,
                resourceUnits: units,
                returnable,
                assistance: a.assistance,
                returnPlan: a.returnPlan?.trim().slice(0, 160),
                problemResult: "unknown" as const,
              }
            : {}),
        },
      ],
    };
  }
  if (a.type === "near-return" || a.type === "near-outcome") {
    const r = s.nearRequests.find(x => x.id === a.id);
    if (!r || r.kind !== "resource" || !r.resourceId || r.status !== "resolved")
      return s;
    if (receiverLocked(s)) return s;
    if (a.type === "near-outcome") {
      if (
        a.actor !== r.sender ||
        !["resolved", "unresolved", "unknown"].includes(a.result) ||
        r.problemResult === a.result
      )
        return s;
      return {
        ...s,
        nearRequests: s.nearRequests.map(x =>
          x.id === r.id ? { ...x, problemResult: a.result } : x
        ),
      };
    }
    if (!r.returnable) return s;
    const senderDeclare =
      a.stage === "return-declared" &&
      a.actor === r.sender &&
      r.loanState === "out";
    const receiverConfirm =
      a.stage === "returned" &&
      a.actor === receiverFor(s, r) &&
      a.actor === s.inboxAs &&
      r.loanState === "return-declared";
    if (!senderDeclare && !receiverConfirm) return s;
    return {
      ...s,
      nearRequests: s.nearRequests.map(x =>
        x.id === r.id ? { ...x, loanState: a.stage } : x
      ),
    };
  }
  if (a.type === "near-progress" || a.type === "near-message") {
    const r = s.nearRequests.find(x => x.id === a.id);
    if (!r) return s;
    const isReceiver = a.actor === receiverFor(s, r) && a.actor === s.inboxAs;
    const isSender = a.actor === r.sender;
    if (a.type === "near-message") {
      if (
        r.kind !== "chat" ||
        r.status !== "accepted" ||
        !a.text.trim() ||
        !(isSender || isReceiver) ||
        (isReceiver ? receiverLocked(s) : phoneLocked(s))
      )
        return s;
      return {
        ...s,
        nearRequests: s.nearRequests.map(x =>
          x.id === r.id
            ? {
                ...x,
                messages: [
                  ...x.messages,
                  {
                    author: actorName(s, a.actor),
                    text: a.text.trim().slice(0, 160),
                  },
                ],
              }
            : x
        ),
      };
    }
    const senderResolve =
      a.status === "resolved" &&
      r.kind !== "chat" &&
      isSender &&
      (r.kind === "move"
        ? r.status === "handling"
        : r.resourceId && r.assistance && r.assistance !== "borrow"
          ? r.status === "delivering"
          : ["ready", "delivering"].includes(r.status)) &&
      !(r.resourceId ? receiverLocked(s) : phoneLocked(s));
    if (
      senderResolve &&
      r.resourceId &&
      getResourceAvailability(
        s,
        r.resourceId,
        r.resourceStock ?? 0,
        r.returnable ?? true
      ) < (r.resourceUnits ?? 1)
    )
      return s;
    const permitted: NearRequest["status"][] =
      r.status === "submitted"
        ? ["accepted", "declined"]
        : r.status === "accepted" && r.kind === "move"
          ? ["handling"]
          : r.status === "accepted" && r.kind === "resource"
            ? ["ready"]
            : r.status === "ready" &&
                r.kind === "resource" &&
                (!r.resourceId || r.assistance !== "borrow")
              ? ["delivering"]
              : [];
    if (
      !senderResolve &&
      !(isReceiver && !receiverLocked(s) && permitted.includes(a.status))
    )
      return s;
    return {
      ...s,
      nearRequests: s.nearRequests.map(x =>
        x.id === r.id
          ? {
              ...x,
              status: a.status,
              ...(senderResolve && r.resourceId
                ? {
                    loanState: r.returnable ? ("out" as const) : undefined,
                    problemResult: r.problemResult ?? ("unknown" as const),
                  }
                : {}),
            }
          : x
      ),
    };
  }
  return s;
}
