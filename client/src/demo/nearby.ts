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
export type NearRequest = {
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
  | {
      type: "near-request";
      target: string;
      kind: NearRequest["kind"];
      topic: string;
    }
  | {
      type: "near-progress";
      id: string;
      status: NearRequest["status"];
      actor: string;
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
    place: "湖畔公园",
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
    place: "湖畔公园",
    zone: "A区·步道侧",
    slot: "A-18",
    x: 70,
    y: 35,
    presence: "安静在场" as Presence,
    chatOpen: false,
    toolsOpen: true,
    resourceOpen: false,
    resourceState: "未开放" as ResourceState,
  },
  {
    id: "snow-host",
    place: "城市驿站",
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
export const receiverOptions = [
  { id: "self", label: "本人 · 本车接收人" },
  { id: "guest", label: "另一驾驶者 · 本车工具接收人" },
  { id: "camp-host", label: "阿岚 · Chiikawa 痛车（示例）" },
  { id: "family-host", label: "林林 · Hello Kitty 痛车（示例）" },
  { id: "snow-host", label: "木一 · 海岸线主题车（示例）" },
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
    ...spots.filter(x => x.place === s.place && x.locationPublic),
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
const phoneLocked = (s: DemoState) =>
  s.bound && (s.vehicle !== "parked" || s.resumeNeeded);
const receiverLocked = (s: DemoState) =>
  s.vehicle !== "parked" || s.resumeNeeded;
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
    if (
      phoneLocked(s) ||
      !requestAllowed(s, a.target, a.kind) ||
      !a.topic.trim() ||
      s.nearRequests.some(
        x =>
          x.target === a.target &&
          x.kind === a.kind &&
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
        },
      ],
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
        : ["ready", "delivering"].includes(r.status)) &&
      !phoneLocked(s);
    const permitted: NearRequest["status"][] =
      r.status === "submitted"
        ? ["accepted", "declined"]
        : r.status === "accepted" && r.kind === "move"
          ? ["handling"]
          : r.status === "accepted" && r.kind === "resource"
            ? ["ready"]
            : r.status === "ready" && r.kind === "resource"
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
        x.id === r.id ? { ...x, status: a.status } : x
      ),
    };
  }
  return s;
}
