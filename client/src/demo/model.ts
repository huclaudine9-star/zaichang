import type { Dispatch } from "react";
import { scopeContains } from "./geo";
import {
  initialCommerceState,
  reduceCommerceAction,
  type CommerceAction,
  type CommerceState,
} from "./commerce";
import {
  initialCommunityState,
  reduceCommunityAction,
  type CommunityAction,
  type CommunityState,
} from "./community";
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
  | "culture"
  | "scan"
  | "create"
  | "encounter"
  | "shop"
  | "gratitude";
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
  area?: string;
  featured?: boolean;
};
export const activities: Activity[] = [
  {
    id: "music",
    title: "带一首歌，坐一会儿",
    subtitle: "音乐 × 野餐",
    topic: "音乐",
    time: "今天 16:00",
    duration: "45 分钟",
    place: "漕河泾公园 · 公共草坪",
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
    place: "漕河泾公园 · 公共步道",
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
    place: "上海市 · 公共露台",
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
    place: "漕河泾公园 · 自然步道",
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
    place: "上海市 · 公共露台",
    members: 2,
    capacity: 6,
    host: "阿岚",
    image: "/images/camp.jpg",
    color: "#DCE8CA",
    icon: "tent",
    condition: "示例许可区域，仅轻量休憩，不生火。",
  },
  {
    id: "thanksgiving",
    title: "把谢谢写给邻居",
    subtitle: "感恩节余温 · 邻里感谢卡",
    topic: "节日",
    time: "今天 16:30",
    duration: "60 分钟",
    place: "漕河泾公园周边 · 社区共享空间（示例）",
    area: "漕河泾公园",
    members: 5,
    capacity: 12,
    host: "邻里组局人",
    image: "",
    color: "#F5E6A6",
    icon: "gift",
    condition:
      "日期与场地为组局示例，需确认开放；可只写一张卡，不采集私人联系方式。",
    featured: true,
  },
  {
    id: "christmas",
    title: "做一枚圣诞车内小饰品",
    subtitle: "圣诞手作 · 把节日带进车里",
    topic: "节日",
    time: "12.12 14:00",
    duration: "90 分钟",
    place: "漕河泾公园周边 · 社区手作桌（示例）",
    area: "漕河泾公园",
    members: 6,
    capacity: 12,
    host: "邻里组局人",
    image: "",
    color: "#DCE8CA",
    icon: "gift",
    condition:
      "材料与场地待确认；饰品不遮挡视线、不占安全气囊区域，完成后驻车摆放。",
    featured: true,
  },
  {
    id: "cricket",
    title: "周末板球入门局",
    subtitle: "板球 · 先学会一起接球",
    topic: "运动",
    time: "12.13 10:00",
    duration: "90 分钟",
    place: "上海市 · 运动场地（组局示例，待确认）",
    area: "上海市",
    members: 5,
    capacity: 10,
    host: "运动组局人",
    image: "",
    color: "#DCE5FA",
    icon: "sport",
    condition:
      "球场、器材与场地规则待核对；新手友好，不将公园认定为可打板球的场地。",
    featured: true,
  },
  {
    id: "padel",
    title: "板式网球，约一场双打",
    subtitle: "Padel · 新手也能找搭子",
    topic: "运动",
    time: "今天 18:30",
    duration: "90 分钟",
    place: "漕河泾公园周边 · 球场候选（示例）",
    area: "漕河泾公园",
    members: 2,
    capacity: 4,
    host: "运动组局人",
    image: "",
    color: "#E6DDF6",
    icon: "sport",
    condition:
      "不是场地预约；场地、租拍与费用须发起人另行核对，不承诺附近已有开放球场。",
    featured: true,
  },
  {
    id: "pickle",
    title: "皮克球新手友好局",
    subtitle: "Pickleball · 先来一轮热身",
    topic: "运动",
    time: "今天 16:30",
    duration: "60 分钟",
    place: "漕河泾公园周边 · 运动空间候选（示例）",
    area: "漕河泾公园",
    members: 3,
    capacity: 8,
    host: "运动组局人",
    image: "",
    color: "#DCE8CA",
    icon: "sport",
    condition: "器材、场地与活动许可待确认；新手可先观摩，不要求已有水平。",
    featured: true,
  },
  {
    id: "gaming",
    title: "王者荣耀，线下组个五排",
    subtitle: "同城游戏 · 一起共创小战术",
    topic: "游戏",
    time: "今晚 19:30",
    duration: "90 分钟",
    place: "漕河泾公园周边 · 社区共享客厅（示例）",
    area: "漕河泾公园",
    members: 3,
    capacity: 5,
    host: "游戏组局人",
    image: "",
    color: "#DCE5FA",
    icon: "game",
    condition:
      "仅成年线下同玩组局示例；公共地点需核对，账号和战绩自愿分享，不默认采集。",
    featured: true,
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
  createdActivities: Activity[];
  registrations: string[];
  plannedStops: string[];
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
  commerce: CommerceState;
  community: CommunityState;
};
export function initialState(): DemoState {
  return {
    vehicle: "parked",
    bound: false,
    resumeNeeded: false,
    place: "漕河泾公园",
    discoverable: false,
    mode: "安静参加",
    intentTopic: "音乐",
    duration: "45 分钟",
    selected: "music",
    createdActivities: [],
    registrations: [],
    plannedStops: [],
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
    commerce: initialCommerceState(),
    community: initialCommunityState(),
  };
}
export type Action =
  | NearAction
  | CommerceAction
  | CommunityAction
  | { type: "patch"; data: Partial<DemoState> }
  | { type: "vehicle"; value: VehicleState }
  | { type: "resume" }
  | { type: "join"; id: string; party?: number }
  | { type: "create-activity"; activity: Activity }
  | { type: "plan-stop"; id: string }
  | { type: "leave"; id: string }
  | { type: "prepare"; key: string }
  | { type: "redeem" }
  | { type: "reset" };
export function allActivities(s: DemoState): Activity[] {
  return [...s.createdActivities, ...activities];
}
export function getActivity(s: DemoState, id: string): Activity | undefined {
  return allActivities(s).find(activity => activity.id === id);
}
export function getOptionalTask(id: string) {
  return (
    optionalTasks[id] ?? {
      title: "确认一件大家愿意一起做的小事",
      done: "已确认本次共同任务",
      note: "公共场地与参与条件需核对，任务可跳过。",
    }
  );
}
export function currentRegistration(s: DemoState): Activity | undefined {
  return (
    allActivities(s).find(
      x => x.id === s.selected && s.registrations.includes(x.id)
    ) ?? s.registrations.map(id => getActivity(s, id)).find(Boolean)
  );
}
export function canJoin(s: DemoState, id: string, party = 1): boolean {
  const activity = getActivity(s, id);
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
  if (origin.activityId && !getActivity(s, origin.activityId))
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
  if (["culture", "cards", "credits", "shop"].includes(source)) return "culture";
  if (
    ["together", "detail", "intent", "connections", "create"].includes(source)
  )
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
  if (a.type.startsWith("commerce-"))
    return reduceCommerceAction(s, a as CommerceAction);
  if (a.type.startsWith("community-"))
    return reduceCommunityAction(s, a as CommunityAction);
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
  if (a.type === "plan-stop") {
    if (locked(s, "cockpit") || !getActivity(s, a.id)) return s;
    return {
      ...s,
      plannedStops: s.plannedStops.includes(a.id)
        ? s.plannedStops.filter(id => id !== a.id)
        : [...s.plannedStops, a.id],
    };
  }
  if (a.type === "create-activity") {
    const activity = a.activity;
    if (
      locked(s, "phone") ||
      !activity.id.startsWith("local-") ||
      getActivity(s, activity.id) ||
      !activity.title.trim() ||
      !activity.time.trim() ||
      !activity.place.trim() ||
      !activity.condition.trim() ||
      !Number.isInteger(activity.capacity) ||
      activity.capacity < 2 ||
      activity.capacity > 20 ||
      !scopeContains(activity.area ?? activity.place, s.place)
    )
      return s;
    const safe = {
      ...activity,
      title: activity.title.trim().slice(0, 60),
      place: activity.place.trim().slice(0, 100),
      condition: activity.condition.trim().slice(0, 200),
      host: "本次组局人",
      members: 0,
    };
    return {
      ...s,
      createdActivities: [safe, ...s.createdActivities],
      selected: safe.id,
      registrations: [...s.registrations, safe.id],
      partySizes: { ...s.partySizes, [safe.id]: 1 },
      messages: [
        ...s.messages,
        {
          activityId: safe.id,
          author: "本次组局人",
          text: "先核对公共场地与参与条件，再一起出去玩。",
        },
      ],
    };
  }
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
              a.data.place === "上海市" ? "snow-host" : "camp-host",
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
