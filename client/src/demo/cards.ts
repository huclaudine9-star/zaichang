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
  drivingSticker: string;
  stickerPublic: boolean;
  equipment: string[];
  profileVisibility: string;
  carVisibility: string;
  activityIds: string[];
  resourceOnly?: boolean;
};
export const wrapCategories = [
  "萌趣角色",
  "动漫彩绘",
  "赛道机能",
  "生活图案",
  "游戏像素",
] as const;
export type WrapCategory = (typeof wrapCategories)[number];
export type SkinOption = {
  id: string;
  label: string;
  image: string | null;
  description: string;
  color: string;
  category: WrapCategory;
};
export const skins: SkinOption[] = [
  {
    id: "Chiikawa软萌出走",
    label: "Chiikawa软萌出走",
    image:
      "/manus-storage/public/async-images/2HMeHQ0HiSnhxkVQVTacfW/image-1.webp",
    description: "吉伊卡哇 × 天蓝奶油",
    color: "#BBDDF3",
    category: "萌趣角色",
  },
  {
    id: "Hello Kitty蝴蝶结",
    label: "Hello Kitty蝴蝶结",
    image:
      "/manus-storage/public/async-images/2HMeHQ0HiSnhxkVQVTacfW/image-2.webp",
    description: "凯蒂猫 × 珍珠紫粉",
    color: "#DBCEF0",
    category: "萌趣角色",
  },
  {
    id: "海岸线",
    label: "海岸线",
    image: null,
    description: "蓝色条带",
    color: "#315ACB",
    category: "生活图案",
  },
  {
    id: "落日信号",
    label: "落日信号",
    image: null,
    description: "暖色图形",
    color: "#D98A65",
    category: "生活图案",
  },
  {
    id: "青草地",
    label: "青草地",
    image: null,
    description: "绿色小旅程",
    color: "#829C66",
    category: "生活图案",
  },
  {
    id: "漫樱霓光",
    label: "漫樱霓光",
    category: "动漫彩绘",
    image:
      "/manus-storage/public/async-images/uGEB93QyQRZbll3n0WFoYi/image-1.webp",
    description: "珍珠白 × 樱花粉 · 大幅动漫彩绘",
    color: "#EE9CBF",
  },
  {
    id: "紫电星使",
    label: "紫电星使",
    category: "动漫彩绘",
    image:
      "/manus-storage/public/async-images/uGEB93QyQRZbll3n0WFoYi/image-2.webp",
    description: "紫晶 × 青蓝 · 星轨角色",
    color: "#9274D3",
  },
  {
    id: "蓝焰竞速",
    label: "蓝焰竞速",
    category: "赛道机能",
    image:
      "/manus-storage/public/async-images/uGEB93QyQRZbll3n0WFoYi/image-3.webp",
    description: "电光蓝 × 玫红 · 竞速条带",
    color: "#4168D9",
  },
  {
    id: "黄萌怪兽",
    label: "黄萌怪兽",
    category: "萌趣角色",
    image:
      "/manus-storage/public/async-images/uGEB93QyQRZbll3n0WFoYi/image-4.webp",
    description: "明亮黄 × 涂鸦黑 · 小怪兽表情",
    color: "#F2D15A",
  },
  {
    id: "莓莓熊派对",
    label: "莓莓熊派对",
    category: "萌趣角色",
    image:
      "/manus-storage/public/async-images/uGEB93QyQRZbll3n0WFoYi/image-5.webp",
    description: "莓果粉 × 奶油白 · 软萌野餐",
    color: "#E985B0",
  },
  {
    id: "薄荷海游",
    label: "薄荷海游",
    category: "生活图案",
    image:
      "/manus-storage/public/async-images/DXxLmOYnW7Gvhr9oSXCZOr/image-1.webp",
    description: "薄荷青 × 珊瑚橙 · 海洋涂鸦",
    color: "#62C8C3",
  },
  {
    id: "黑白漫画",
    label: "黑白漫画",
    category: "动漫彩绘",
    image:
      "/manus-storage/public/async-images/DXxLmOYnW7Gvhr9oSXCZOr/image-2.webp",
    description: "珍珠白 × 墨黑 · 漫画分镜",
    color: "#9FA4B2",
  },
  {
    id: "像素玩家",
    label: "像素玩家",
    category: "游戏像素",
    image:
      "/manus-storage/public/async-images/DXxLmOYnW7Gvhr9oSXCZOr/image-3.webp",
    description: "午夜蓝 × 荧光紫 · 像素冒险",
    color: "#6457B8",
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
    title: "露营 · 音乐同好",
    description: "找个草地，一起坐坐。",
    nickname: "小屿",
    bio: "周末想找个公共草地一起露营。带一首歌或一杯咖啡来，不必很会聊天。",
    hobbies: ["轻露营", "手冲咖啡", "音乐", "Chiikawa"],
    hooks: ["周末一起露营", "带一首歌坐一会儿", "现在方便走一段"],
    carHooks: ["一起聊 Chiikawa", "周末一起露营", "分享一首歌"],
    pace: "先一起坐一会儿，不必急着自我介绍",
    carAlias: "Chiikawa 痛车",
    vehicleForm: "紧凑型 SUV",
    features: ["Chiikawa", "天蓝奶油色"],
    carNote: "把喜欢的小角色，带进每一次周末出发。",
    skin: "Chiikawa软萌出走",
    drivingSticker: "车还小，不太懂事",
    stickerPublic: true,
    equipment: [
      "急救药箱",
      "敷料",
      "医用手套",
      "血氧仪",
      "干粉灭火器",
      "应急照明",
      "救生绳",
      "救生圈",
    ],
  },
  {
    id: "family",
    title: "亲子 · 公园搭子",
    description: "大人聊聊，孩子一起看树叶。",
    nickname: "小禾",
    bio: "周末想一起带娃去公园，看看树叶、晒晒太阳。各自照顾自己的孩子，时间有弹性就好。",
    hobbies: ["Hello Kitty", "亲子出游", "自然观察"],
    hooks: ["周末一起带娃去公园", "一起找条轻松步道", "聊聊 Hello Kitty"],
    carHooks: ["聊聊 Hello Kitty", "周末一起带娃去公园", "亲子短途出游"],
    pace: "不赶时间，孩子累了就休息",
    carAlias: "Hello Kitty 痛车",
    vehicleForm: "家庭 MPV",
    features: ["Hello Kitty", "蝴蝶结主题"],
    carNote: "今天的理想，是全家都开心。",
    skin: "Hello Kitty蝴蝶结",
    drivingSticker: "理想就是老婆开心",
    stickerPublic: true,
    equipment: [
      "AED",
      "急救药箱",
      "心电监护仪",
      "便携氧气瓶",
      "220V 电源",
      "应急照明",
    ],
  },
  {
    id: "snow",
    title: "户外 · 旅行搭子",
    description: "一起聊下一站，路上也愿意帮一把。",
    nickname: "阿森",
    bio: "喜欢滑雪、风景摄影，也喜欢运动之后一起放空。想找聊得来的户外搭子，各自开车，目的地见。",
    hobbies: ["滑雪", "旅行", "风景摄影"],
    hooks: ["聊聊周末户外目的地", "运动后一起喝杯咖啡", "交换一首路上听的歌"],
    carHooks: [
      "聊聊周末户外目的地",
      "运动后一起喝杯咖啡",
      "交换一首路上听的歌",
    ],
    pace: "不比速度，也不比较水平",
    carAlias: "海岸线主题车",
    vehicleForm: "旅行轿车",
    features: ["海岸线", "蓝色条带"],
    carNote: "想把下一站的风景，放在车身上。",
    skin: "海岸线",
    drivingSticker: "实习驾驶员，路上请善待我",
    stickerPublic: true,
    equipment: ["AED", "急救药箱", "救生绳", "充气泵", "测压工具"],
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
    drivingSticker: p.drivingSticker,
    equipment: [...p.equipment],
    // A theme/preset change never silently grants a new public permission.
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
    profileVisibility: "授权公开",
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
    bio: "现在方便一起走一段。先让狗狗闻闻，再慢慢聊；狗狗接触之前先问一声。",
    hobbies: ["牵绳散步", "狗狗", "公园观察"],
    hooks: ["现在一起牵绳散步", "找一段安静步道"],
    carHooks: ["现在一起牵绳散步"],
    pace: "先征询，彼此保留空间",
    carAlias: "青草地主题车",
    vehicleForm: "小型 SUV",
    features: ["青草地", "狗狗出行"],
    carNote: "从一段散步，认识一个新朋友。",
    skin: "青草地",
    drivingSticker: "不催我，我也不催你",
    stickerPublic: false,
    equipment: [],
    profileVisibility: "本次活动成员",
    carVisibility: "本次活动成员",
    activityIds: ["dogs"],
  },
];
const resourceLoadouts: Record<string, string[]> = {
  "camp-host": [
    "血氧仪",
    "救生绳",
    "救生圈",
    "急救药箱",
    "敷料",
    "医用手套",
    "干粉灭火器",
    "应急照明",
    "220V 电源",
    "应急启动电源",
    "充气泵",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
  "family-host": [
    "AED",
    "心电监护仪",
    "便携氧气瓶",
    "急救药箱",
    "220V 电源",
    "应急照明",
    "应急启动电源",
    "充气泵",
  ],
  "snow-host": [
    "AED",
    "急救药箱",
    "救生绳",
    "救生圈",
    "血氧仪",
    "220V 电源",
    "充气泵",
    "测压工具",
    "应急启动电源",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
  "park-volunteer": [
    "AED",
    "血氧仪",
    "救生绳",
    "救生圈",
    "急救药箱",
    "干粉灭火器",
    "应急照明",
    "应急启动电源",
    "充气泵",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
  "park-medical": ["AED", "血氧仪", "心电监护仪", "便携氧气瓶", "急救药箱"],
  "park-service": [
    "救生绳",
    "救生圈",
    "干粉灭火器",
    "应急照明",
    "220V 电源",
    "便携氧气瓶",
    "心电监护仪",
    "应急启动电源",
    "充气泵",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
  "xuhui-host": [
    "AED",
    "心电监护仪",
    "便携氧气瓶",
    "急救药箱",
    "血氧仪",
    "应急启动电源",
    "充气泵",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
  "pudong-host": [
    "AED",
    "干粉灭火器",
    "应急照明",
    "救生绳",
    "救生圈",
    "急救药箱",
    "220V 电源",
    "应急启动电源",
    "充气泵",
    "千斤顶",
    "扳手",
    "止轮器",
  ],
};
for (const card of sampleCards)
  if (resourceLoadouts[card.id])
    card.equipment = [...resourceLoadouts[card.id]];
for (const [id, alias, activityIds] of [
  ["park-volunteer", "公园邻里共享车", ["thanksgiving", "pickle"]],
  ["park-medical", "社区设备共享车", []],
  ["park-service", "公园周边服务车", ["padel", "gaming"]],
  ["xuhui-host", "徐汇邻里共享车", []],
  ["pudong-host", "浦东共享工具车", []],
] as [string, string, string[]][])
  sampleCards.push({
    ...presets[2],
    id,
    carAlias: alias,
    nickname: "本次提供者",
    bio: "",
    hobbies: [],
    hooks: [],
    carHooks: ["核对物资与取送方式"],
    vehicleForm: "共享装备服务车",
    features: ["社区互助", "装备共享"],
    carNote: "我车里有，而且这次愿意拿出来。",
    drivingSticker: "附近有需要，可以帮一把",
    stickerPublic: false,
    equipment: [...resourceLoadouts[id]],
    profileVisibility: "仅自己",
    carVisibility: "授权公开",
    activityIds,
    resourceOnly: true,
  });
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
    drivingSticker: state.drivingSticker,
    stickerPublic: state.stickerPublic,
    equipment: state.equipment,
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
