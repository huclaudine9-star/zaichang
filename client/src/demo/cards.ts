import type { DemoState } from "./model";

export type Audience = "self" | "nearby" | "members";
export type CardKind = "person" | "car";
export type CardIdentity = {
  id: string;
  nickname: string;
  bio: string;
  hobbies: string[];
  hooks: string[];
  carHooks: string[];
  pace: string;
  carAlias: string;
  vehicleForm: string;
  features: string[];
  carNote: string;
  skin: string;
  profileVisibility: string;
  carVisibility: string;
  activityIds: string[];
};
export const skins = [
  {
    id: "Chiikawa软萌出走",
    label: "Chiikawa软萌出走",
    image:
      "/manus-storage/public/async-images/2HMeHQ0HiSnhxkVQVTacfW/image-1.webp",
    description: "吉伊卡哇 × 天蓝奶油 · 未授权概念",
    color: "#BBDDF3",
  },
  {
    id: "Hello Kitty蝴蝶结",
    label: "Hello Kitty蝴蝶结",
    image:
      "/manus-storage/public/async-images/2HMeHQ0HiSnhxkVQVTacfW/image-2.webp",
    description: "凯蒂猫 × 珍珠紫粉 · 未授权概念",
    color: "#DBCEF0",
  },
  {
    id: "海岸线",
    label: "海岸线",
    image: null,
    description: "蓝色条带 · 原创二维主题",
    color: "#315ACB",
  },
  {
    id: "落日信号",
    label: "落日信号",
    image: null,
    description: "暖色图形 · 原创二维主题",
    color: "#D98A65",
  },
  {
    id: "青草地",
    label: "青草地",
    image: null,
    description: "绿色小旅程 · 原创二维主题",
    color: "#829C66",
  },
];
export type PersonaPreset = Omit<
  CardIdentity,
  "id" | "profileVisibility" | "carVisibility" | "activityIds"
> & {
  id: string;
  title: string;
  description: string;
};
export const presets: PersonaPreset[] = [
  {
    id: "relax",
    title: "露营 · 放松派",
    description: "来自露营画像的节奏与共同活动线索；内容为设计推导。",
    nickname: "小屿",
    bio: "周末想把时间留给草地、咖啡和一首歌。喜欢先一起坐一会儿，不必急着自我介绍。",
    hobbies: ["轻露营", "手冲咖啡", "音乐"],
    hooks: [
      "你会带哪首歌出门？",
      "后备厢怎么分区更顺手？",
      "折叠椅与野餐垫怎么选？",
    ],
    carHooks: [
      "后备厢怎么分区更顺手？",
      "折叠椅与野餐垫怎么选？",
      "喜欢哪款角色贴纸？",
    ],
    pace: "先一起做点小事，安静参加也很好",
    carAlias: "不赶路号",
    vehicleForm: "车型暂不公开",
    features: ["折叠桌椅收纳", "后备厢整理中", "轻露营出行"],
    carNote:
      "想遇见喜欢公共草地、咖啡和收纳小技巧的同好。设备与装备为自述，不代表共享承诺。",
    skin: "Chiikawa软萌出走",
  },
  {
    id: "family",
    title: "亲子 · 短途派",
    description: "来自亲子画像的准备、短途与弹性节奏；不公开儿童资料。",
    nickname: "小禾",
    bio: "喜欢不赶时间的短途散步和自然观察。想和重视舒适、互相体谅的人一起做些轻松的小事。",
    hobbies: ["自然观察", "亲子短途", "出行整理"],
    hooks: [
      "短途出门哪些东西最实用？",
      "车内收纳怎么留出活动空间？",
      "公园里能一起观察些什么？",
    ],
    carHooks: [
      "安全座椅布置与用品分区怎么兼顾？",
      "短途出门哪些准备最实用？",
      "喜欢哪种蝴蝶结小物？",
    ],
    pace: "时间留有弹性，不催回应、不强制合影",
    carAlias: "慢慢出发号",
    vehicleForm: "车型暂不公开",
    features: ["安全座椅布置话题", "日常用品分区", "短途出行准备"],
    carNote:
      "想遇见愿意互相体谅、分享出行准备经验的同好。不提供搭车或儿童看护服务。",
    skin: "Hello Kitty蝴蝶结",
  },
  {
    id: "snow",
    title: "滑雪 · 放空派",
    description: "来自滑雪画像的装备、运动放空与同行交流；水平不作推定。",
    nickname: "阿森",
    bio: "喜欢运动之后那种脑袋放空的感觉。可以一起聊装备、拍些风景，不比速度，也不急着证明自己。",
    hobbies: ["滑雪", "装备整理", "风景摄影"],
    hooks: [
      "长装备怎么放更稳妥？",
      "租装备还是自带？",
      "运动结束之后想听什么歌？",
    ],
    carHooks: [
      "长装备怎么放更稳妥？",
      "运动用品怎么分区整理？",
      "喜欢哪款蓝色车身图形？",
    ],
    pace: "先聊装备和风景，不比较水平",
    carAlias: "雪线之外号",
    vehicleForm: "车型暂不公开",
    features: ["长装备收纳话题", "运动用品整理", "行后休憩空间"],
    carNote: "想遇见愿意交流装备和运动体验的同好。不是教练认证，也不撮合搭车。",
    skin: "海岸线",
  },
];
export function applyPreset(presetId: string): Partial<DemoState> {
  const p = presets.find(preset => preset.id === presetId);
  if (!p) return {};
  return {
    nickname: p.nickname,
    bio: p.bio,
    hobbies: [...p.hobbies],
    conversationHooks: [...p.hooks],
    carConversationHooks: [...p.carHooks],
    connectionPace: p.pace,
    carAlias: p.carAlias,
    vehicleForm: p.vehicleForm,
    carFeatures: [...p.features],
    carNote: p.carNote,
    skin: p.skin,
  };
}
export const sampleCards: CardIdentity[] = [
  {
    ...presets[0],
    id: "camp-host",
    nickname: "阿岚",
    profileVisibility: "授权公开",
    carVisibility: "授权公开",
    activityIds: ["music", "camp"],
  },
  {
    ...presets[1],
    id: "family-host",
    nickname: "林林",
    profileVisibility: "本次活动成员",
    carVisibility: "授权公开",
    activityIds: ["family"],
  },
  {
    ...presets[2],
    id: "snow-host",
    nickname: "木一",
    profileVisibility: "授权公开",
    carVisibility: "授权公开",
    activityIds: ["travel"],
  },
  {
    id: "dog-host",
    nickname: "小北",
    bio: "先让狗狗闻闻，再慢慢聊。互动之前会先问一声，也欢迎安静散步。",
    hobbies: ["牵绳散步", "公园观察"],
    hooks: ["怎么找到安静的散步路线？", "狗狗互动前该先问些什么？"],
    carHooks: ["牵绳出行用品怎么整理？"],
    pace: "先征询，彼此保留空间",
    carAlias: "闻闻再走号",
    vehicleForm: "车型暂不公开",
    features: ["牵绳出行准备", "日常用品整理"],
    carNote: "想聊散步与出行准备，不分享实时住址。",
    skin: "青草地",
    profileVisibility: "本次活动成员",
    carVisibility: "本次活动成员",
    activityIds: ["dogs"],
  },
];
export function getOwnCard(state: DemoState): CardIdentity {
  return {
    id: "self",
    nickname: state.nickname,
    bio: state.bio,
    hobbies: state.hobbies,
    hooks: state.conversationHooks,
    carHooks: state.carConversationHooks,
    pace: state.connectionPace,
    carAlias: state.carAlias,
    vehicleForm: state.vehicleForm,
    features: state.carFeatures,
    carNote: state.carNote,
    skin: state.skin,
    profileVisibility: state.profileVisibility,
    carVisibility: state.carVisibility,
    activityIds: state.registrations,
  };
}
export function getCard(state: DemoState, id: string): CardIdentity {
  return id === "self"
    ? getOwnCard(state)
    : (sampleCards.find(card => card.id === id) ?? getOwnCard(state));
}
export function getHostCard(activityId: string): CardIdentity {
  return (
    sampleCards.find(card => card.activityIds.includes(activityId)) ??
    sampleCards[0]
  );
}
export function canSee(
  scope: string,
  audience: Audience,
  hasMembership: boolean
): boolean {
  if (audience === "self") return true;
  if (scope === "授权公开") return true;
  return scope === "本次活动成员" && audience === "members" && hasMembership;
}
export function hasCardMembership(
  state: DemoState,
  card: CardIdentity
): boolean {
  return (
    state.registrations.includes(state.selected) &&
    card.activityIds.includes(state.selected)
  );
}
export function isOwnDiscoverable(state: DemoState): boolean {
  return (
    state.discoverable &&
    state.myCarConfirmed &&
    state.locationPublic &&
    state.carVisibility === "授权公开" &&
    state.vehicle === "parked" &&
    !state.resumeNeeded
  );
}
