import type { Dispatch } from "react";
import {
  reduceNearAction,
  type NearAction,
  type NearRequest,
  type CreditGift,
  type Presence,
  type ResourceState,
} from "./nearby";

export type VehicleState = "parked" | "driving" | "unknown" | "takeover";
export type Page =
  | "nearby"
  | "intent"
  | "detail"
  | "together"
  | "cards"
  | "cardview"
  | "connections"
  | "credits"
  | "tools"
  | "help"
  | "culture";
export type Mode = "看看就好" | "安静参加" | "愿意聊聊";
export type Activity = {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  time: string;
  duration: string;
  place: string;
  members: number;
  capacity: number;
  host: string;
  image: string;
  color: string;
  icon: string;
  condition: string;
  complex?: boolean;
};
export const activities: Activity[] = [
  {
    id: "music",
    title: "带一首歌，坐一会儿",
    subtitle: "音乐 × 野餐",
    topic: "音乐",
    time: "今天 16:00",
    duration: "45 分钟",
    place: "湖畔公园 · 公共草坪",
    members: 3,
    capacity: 6,
    host: "阿岚",
    image: "/images/picnic.jpg",
    color: "#F5E6A6",
    icon: "music",
    condition: "无需演唱，可安静听；自带饮水。",
  },
  {
    id: "dogs",
    title: "狗狗先闻闻，我们慢慢聊",
    subtitle: "狗狗 × 散步",
    topic: "狗狗",
    time: "今天 16:30",
    duration: "30 分钟",
    place: "湖畔公园 · 公共步道",
    members: 2,
    capacity: 4,
    host: "小北",
    image: "/images/dog.jpg",
    color: "#DCE8CA",
    icon: "dog",
    condition: "示例场所允许牵绳携宠；接触前先征询主人。",
    complex: true,
  },
  {
    id: "travel",
    title: "下一站，不急着出发",
    subtitle: "旅行 × 设计交流",
    topic: "旅行",
    time: "明天 10:00",
    duration: "60 分钟",
    place: "城市驿站 · 公共露台",
    members: 4,
    capacity: 8,
    host: "木一",
    image: "/images/camp.jpg",
    color: "#DCE5FA",
    icon: "map",
    condition: "分享一个公共目的地；各自到达，不撮合搭车。",
  },
  {
    id: "family",
    title: "捡叶子，也收集小问题",
    subtitle: "亲子 × 自然观察",
    topic: "亲子",
    time: "明天 09:30",
    duration: "40 分钟",
    place: "湖畔公园 · 自然步道",
    members: 4,
    capacity: 8,
    host: "林林",
    image: "/images/picnic.jpg",
    color: "#F4D7C8",
    icon: "leaf",
    condition: "监护人全程陪同，同行儿童计入人数，不建儿童账号。",
    complex: true,
  },
  {
    id: "camp",
    title: "一张折叠椅的下午",
    subtitle: "露营 × 轻松聊天",
    topic: "露营",
    time: "周六 15:00",
    duration: "60 分钟",
    place: "城市驿站 · 公共露台",
    members: 2,
    capacity: 6,
    host: "阿岚",
    image: "/images/camp.jpg",
    color: "#DCE8CA",
    icon: "tent",
    condition: "示例许可区域，仅轻量休憩，不生火。",
  },
];
export const preparation = [
  { key: "water", label: "带好饮水" },
  { key: "time", label: "确认集合时间" },
  { key: "condition", label: "已读参与条件" },
];
export const optionalTasks: Record<
  string,
  { title: string; done: string; note: string }
> = {
  music: {
    title: "一首歌，就是一个开场",
    done: "已选示例歌卡：平凡的一天",
    note: "不演唱、不抢答，也可以不选。",
  },
  dogs: {
    title: "一起找一段安静的步道",
    done: "已完成示例共同任务",
    note: "牵好绳，先询问，再让狗狗相遇。",
  },
  travel: {
    title: "分享一个不赶路的地方",
    done: "已分享示例目的地",
    note: "只分享公共目的地，不交换实时位置。",
  },
  family: {
    title: "找到两片不一样的叶子",
    done: "共同观察任务已勾选",
    note: "监护人陪同；不采集儿童资料。",
  },
  camp: {
    title: "一起留下一块干净草地",
    done: "共同清理任务已勾选",
    note: "不排名，随时可跳过。",
  },
};
export type Message = { activityId: string; author: string; text: string };
export type Handoff = {
  to: "phone" | "cockpit";
  page: Page;
  activityId?: string;
  label: string;
};
export type DemoState = {
  vehicle: VehicleState;
  bound: boolean;
  resumeNeeded: boolean;
  place: string;
  discoverable: boolean;
  mode: Mode;
  intentTopic: string;
  duration: string;
  selected: string;
  registrations: string[];
  partySizes: Record<string, number>;
  prepared: string[];
  ended: string[];
  messages: Message[];
  handoff: Handoff | null;
  navigation: "idle" | "submitted" | "accepted";
  contact: "none" | "pending";
  reinvite: boolean;
  credits: number;
  redeemed: boolean;
  qr: "idle" | "accepted" | "acknowledged" | "handled" | "closed";
  nickname: string;
  bio: string;
  skin: string;
  profileVisibility: string;
  carVisibility: string;
  hobbies: string[];
  conversationHooks: string[];
  carConversationHooks: string[];
  connectionPace: string;
  carAlias: string;
  vehicleForm: string;
  carFeatures: string[];
  carNote: string;
  drivingSticker: string;
  stickerPublic: boolean;
  equipment: string[];
  selectedCard: string;
  cardKind: "person" | "car";
  cardAudience: "self" | "nearby" | "members";
  cardReturn: { page: Exclude<Page, "cardview">; activityId?: string } | null;
  savedCars: string[];
  cardRequests: Record<string, string>;
  selectedNearby: string;
  myCarConfirmed: boolean;
  driverId: "self" | "guest";
  toolReceiver: "self" | "guest";
  resourceHolder: "self" | "guest";
  inboxAs: string;
  nearbyPresence: Presence;
  presencePublic: boolean;
  locationPublic: boolean;
  chatOptIn: boolean;
  toolsOptIn: boolean;
  resourceOptIn: boolean;
  resourceState: ResourceState;
  likedCars: string[];
  creditGifts: CreditGift[];
  receivedCredits: Record<string, number>;
  nearRequests: NearRequest[];
  hudLayer: 1 | 2 | 3;
  helpTab: "resources" | "aed";
};
export function initialState(): DemoState {
  return {
    vehicle: "parked",
    bound: false,
    resumeNeeded: false,
    place: "湖畔公园",
    discoverable: false,
    mode: "安静参加",
    intentTopic: "音乐",
    duration: "45 分钟",
    selected: "music",
    registrations: [],
    partySizes: {},
    prepared: [],
    ended: [],
    messages: activities.map(activity => ({
      activityId: activity.id,
      author: `${activity.host} · 主办`,
      text:
        activity.id === "music"
          ? "不用自我介绍，带一首喜欢的歌就好。没有歌也没关系。"
          : `欢迎来${activity.place}，按自己的节奏参加就好。`,
    })),
    handoff: null,
    navigation: "idle",
    contact: "none",
    reinvite: false,
    credits: 8,
    redeemed: false,
    qr: "idle",
    nickname: "小屿",
    bio: "周末想找个公共草地一起露营。带一首歌或一杯咖啡来，不必很会聊天。",
    skin: "Chiikawa软萌出走",
    profileVisibility: "仅自己",
    carVisibility: "仅自己",
    hobbies: ["轻露营", "音乐", "贴纸小物"],
    conversationHooks: ["周末一起露营", "带一首歌坐一会儿", "现在方便走一段"],
    carConversationHooks: ["一起聊 Chiikawa", "周末一起露营", "分享一首歌"],
    connectionPace: "先一起做点小事，安静参加也很好",
    carAlias: "Chiikawa 痛车",
    vehicleForm: "紧凑型 SUV",
    carFeatures: ["Chiikawa", "天蓝奶油色"],
    carNote: "把喜欢的小角色，带进每一次周末出发。",
    drivingSticker: "车还小，不太懂事",
    stickerPublic: false,
    equipment: ["急救药箱", "干粉灭火器"],
    selectedCard: "self",
    cardKind: "car",
    cardAudience: "self",
    cardReturn: null,
    savedCars: [],
    cardRequests: {},
    selectedNearby: "camp-host",
    myCarConfirmed: false,
    driverId: "self",
    toolReceiver: "self",
    resourceHolder: "self",
    inboxAs: "self",
    nearbyPresence: "安静在场",
    presencePublic: false,
    locationPublic: false,
    chatOptIn: false,
    toolsOptIn: false,
    resourceOptIn: false,
    resourceState: "未开放",
    likedCars: [],
    creditGifts: [],
    receivedCredits: {},
    nearRequests: [],
    hudLayer: 2,
    helpTab: "resources",
  };
}
export type Action =
  | NearAction
  | { type: "patch"; data: Partial<DemoState> }
  | { type: "vehicle"; value: VehicleState }
  | { type: "resume" }
  | { type: "join"; id: string; party?: number }
  | { type: "leave"; id: string }
  | { type: "prepare"; key: string }
  | { type: "redeem" }
  | { type: "reset" };
export function currentRegistration(s: DemoState): Activity | undefined {
  return (
    activities.find(
      x => x.id === s.selected && s.registrations.includes(x.id)
    ) ??
    s.registrations.map(id => activities.find(x => x.id === id)).find(Boolean)
  );
}
export function canJoin(s: DemoState, id: string, party = 1): boolean {
  const activity = activities.find(x => x.id === id);
  const count = Math.floor(party);
  return Boolean(
    activity &&
      !s.registrations.includes(id) &&
      !s.ended.includes(id) &&
      Number.isFinite(count) &&
      count >= 1 &&
      count <= activity.capacity - activity.members
  );
}
export function getCardReturnTarget(
  s: DemoState
): NonNullable<DemoState["cardReturn"]> {
  const origin = s.cardReturn ?? { page: "nearby" as const };
  if (origin.activityId && !activities.some(x => x.id === origin.activityId))
    return { page: "nearby" };
  if (
    origin.page === "together" &&
    origin.activityId &&
    !s.registrations.includes(origin.activityId)
  )
    return { ...origin, page: "detail" };
  return origin;
}
export function primaryPage(
  page: Page,
  state: DemoState
): "nearby" | "together" | "culture" {
  const source =
    page === "cardview" ? (state.cardReturn?.page ?? "nearby") : page;
  if (["culture", "cards", "credits"].includes(source)) return "culture";
  if (["together", "detail", "intent", "connections"].includes(source))
    return "together";
  return "nearby";
}
export function secondaryBackPage(
  page: Page,
  state: DemoState,
  source?: Page
): Page {
  return source && source !== page && source !== "cardview"
    ? source
    : primaryPage(page, state);
}
export function reducer(s: DemoState, a: Action): DemoState {
  if (a.type === "driver" || a.type.startsWith("near-"))
    return reduceNearAction(s, a as NearAction);
  if (a.type === "reset") return initialState();
  if (a.type === "vehicle")
    return {
      ...s,
      vehicle: a.value,
      resumeNeeded: a.value === "parked" ? s.resumeNeeded : true,
      discoverable: a.value === "parked" ? s.discoverable : false,
    };
  if (a.type === "resume")
    return s.vehicle === "parked" ? { ...s, resumeNeeded: false } : s;
  if (a.type === "patch") {
    const changingActivity = a.data.selected && a.data.selected !== s.selected;
    const changingPlace = a.data.place && a.data.place !== s.place;
    const next = {
      ...s,
      ...(changingActivity
        ? {
            navigation: "idle" as const,
            contact: "none" as const,
            reinvite: false,
          }
        : {}),
      ...a.data,
      ...(changingPlace
        ? {
            myCarConfirmed: false,
            locationPublic: false,
            discoverable: false,
            selectedNearby:
              a.data.place === "城市驿站" ? "snow-host" : "camp-host",
          }
        : {}),
    };
    if (next.vehicle !== "parked" || next.resumeNeeded)
      next.discoverable = false;
    return next;
  }
  if (a.type === "join") {
    if (!canJoin(s, a.id, a.party ?? 1)) return s;
    const count = Math.floor(a.party ?? 1);
    return {
      ...s,
      registrations: [...s.registrations, a.id],
      partySizes: { ...s.partySizes, [a.id]: count },
    };
  }
  if (a.type === "leave") {
    const partySizes = { ...s.partySizes };
    delete partySizes[a.id];
    return {
      ...s,
      registrations: s.registrations.filter(x => x !== a.id),
      partySizes,
      prepared: s.prepared.filter(x => !x.startsWith(a.id + ":")),
      messages: s.messages.filter(x => x.activityId !== a.id),
      ended: s.ended.filter(x => x !== a.id),
      ...(s.selected === a.id
        ? { contact: "none" as const, reinvite: false }
        : {}),
    };
  }
  if (a.type === "prepare") {
    const id = a.key.split(":")[0];
    if (!s.registrations.includes(id) || s.ended.includes(id)) return s;
    return {
      ...s,
      prepared: s.prepared.includes(a.key)
        ? s.prepared.filter(x => x !== a.key)
        : [...s.prepared, a.key],
    };
  }
  if (a.type === "redeem")
    return s.redeemed || s.credits < 3
      ? s
      : { ...s, credits: s.credits - 3, redeemed: true };
  return s;
}
export function locked(s: DemoState, terminal: "phone" | "cockpit") {
  return (
    (terminal === "cockpit" || s.bound) &&
    (s.vehicle !== "parked" || s.resumeNeeded)
  );
}
export function memberCount(s: DemoState, activity: Activity) {
  return activity.members + (s.partySizes[activity.id] ?? 0);
}
export type DemoProps = {
  state: DemoState;
  dispatch: Dispatch<Action>;
  notify: (s: string) => void;
  phonePage: Page;
  setPhonePage: (p: Page) => void;
};
