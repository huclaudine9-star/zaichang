export type StickerCategory =
  | "路上礼貌"
  | "有点好笑"
  | "兴趣文化"
  | "此刻节奏"
  | "身份自述";
export type DigitalSticker = {
  text: string;
  hudText: string;
  category: StickerCategory;
  symbol:
    | "distance"
    | "light"
    | "rookie"
    | "smile"
    | "heart"
    | "music"
    | "clock"
    | "camera"
    | "help";
};

export const digitalStickers: DigitalSticker[] = [
  {
    text: "请保持车距，给彼此一点空间",
    hudText: "请保持车距",
    category: "路上礼貌",
    symbol: "distance",
  },
  {
    text: "关闭远光，人人有责",
    hudText: "请关闭远光",
    category: "路上礼貌",
    symbol: "light",
  },
  {
    text: "你快你先，别靠太近",
    hudText: "你快你先",
    category: "路上礼貌",
    symbol: "distance",
  },
  {
    text: "实习驾驶员，路上请善待我",
    hudText: "实习驾驶员，请善待",
    category: "路上礼貌",
    symbol: "rookie",
  },
  {
    text: "新手在线，请多关照",
    hudText: "新手在线，请多关照",
    category: "路上礼貌",
    symbol: "rookie",
  },
  {
    text: "请把远光用在投资上",
    hudText: "请把远光用在投资上",
    category: "有点好笑",
    symbol: "light",
  },
  {
    text: "前途很亮，不用远光",
    hudText: "前途很亮，不用远光",
    category: "有点好笑",
    symbol: "light",
  },
  {
    text: "军人自述，愿普通协助",
    hudText: "军人自述，愿普通协助",
    category: "身份自述",
    symbol: "help",
  },
  {
    text: "邻里自述，愿普通协助",
    hudText: "邻里自述，愿普通协助",
    category: "身份自述",
    symbol: "help",
  },
  {
    text: "车还小，不太懂事",
    hudText: "车还小，不太懂事",
    category: "有点好笑",
    symbol: "smile",
  },
  {
    text: "没有新手的谨慎，只有老手的稳重",
    hudText: "只有老手的稳重",
    category: "有点好笑",
    symbol: "smile",
  },
  {
    text: "叽里咕噜说啥呢",
    hudText: "叽里咕噜说啥呢",
    category: "有点好笑",
    symbol: "smile",
  },
  {
    text: "理想就是老婆开心",
    hudText: "理想就是老婆开心",
    category: "兴趣文化",
    symbol: "heart",
  },
  {
    text: "理想就是有钱花",
    hudText: "理想就是有钱花",
    category: "兴趣文化",
    symbol: "heart",
  },
  {
    text: "理想是开上大 G",
    hudText: "理想是开上大 G",
    category: "兴趣文化",
    symbol: "smile",
  },
  {
    text: "今天的 BGM，你来选",
    hudText: "今天的 BGM，你来选",
    category: "兴趣文化",
    symbol: "music",
  },
  {
    text: "通勤赶时间，也请保持车距",
    hudText: "通勤中，请保持车距",
    category: "此刻节奏",
    symbol: "clock",
  },
  {
    text: "通勤赶时间，请多包涵",
    hudText: "通勤赶时间，请多包涵",
    category: "此刻节奏",
    symbol: "clock",
  },
  {
    text: "辅助驾驶中，请勿打扰",
    hudText: "辅助驾驶中，请勿打扰",
    category: "此刻节奏",
    symbol: "clock",
  },
  {
    text: "不催我，我也不催你",
    hudText: "不催我，我也不催你",
    category: "此刻节奏",
    symbol: "smile",
  },
  {
    text: "行车记录中，请留出车距",
    hudText: "行车记录中",
    category: "此刻节奏",
    symbol: "camera",
  },
];
export const stickerCategories: StickerCategory[] = [
  "路上礼貌",
  "有点好笑",
  "兴趣文化",
  "此刻节奏",
  "身份自述",
];
export const equipmentOptions = [
  "AED",
  "血氧仪",
  "急救药箱",
  "干粉灭火器",
  "便携氧气瓶",
  "救生绳",
  "救生圈",
  "应急照明",
  "220V 电源",
  "心电监护仪",
  "敷料",
  "医用手套",
  "充气泵",
  "测压工具",
  "安全带切割/破窗工具",
];
export function getDigitalSticker(text: string): DigitalSticker {
  const value = text.trim();
  return (
    digitalStickers.find(sticker => sticker.text === value) ?? {
      text: value,
      hudText: Array.from(value).slice(0, 10).join(""),
      category: "有点好笑",
      symbol: "smile",
    }
  );
}
