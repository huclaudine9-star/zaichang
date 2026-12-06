import rawTracks from "./ar-tracks.json";
import { getSpot, type Presence } from "./nearby";
import { canSee, skins } from "./cards";
import type { DemoState } from "./model";
import { getDigitalSticker, type DigitalSticker } from "./stickers";

export const AR_VIDEO_URL = "/manus-storage/public/road-ar-source_1894c343.mp4";
export const AR_POSTER_URL = "/media/ar-poster.jpg";
export const AR_DURATION = 90.366667;
export const AR_WIDTH = 960;
export const AR_HEIGHT = 424;
export type ARFrame = {
  t: number;
  x: number;
  y: number;
  w: number;
  h: number;
  valid: boolean;
};
export type ARTrack = {
  id: string;
  cardId: string;
  title: string;
  start: number;
  end: number;
  method: string;
  frames: ARFrame[];
};
export type ARMarker = {
  trackId: string;
  cardId: string;
  title: string;
  alias: string;
  presence: string;
  sticker: string;
  symbol: DigitalSticker["symbol"];
  topic?: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
export const arTracks = rawTracks as ARTrack[];
const presenceText: Record<Presence, string> = {
  愿意聊车: "愿意聊车",
  安静在场: "安静在场",
  "行程紧张，暂不互动": "暂不互动",
  需要普通帮助: "普通帮助",
};

// Coordinates describe the supplied VIDEO, not metres, world position or identity.
// Invalid tracking, extrapolation and large sample gaps fail closed.
export function sampleARTrack(track: ARTrack, time: number): ARFrame | null {
  if (!Number.isFinite(time) || time < track.start || time > track.end)
    return null;
  const frames = track.frames;
  if (
    !frames.length ||
    time < frames[0].t ||
    time > frames[frames.length - 1].t
  )
    return null;
  let index = frames.findIndex(frame => frame.t >= time);
  if (index < 0) return null;
  const b = frames[index];
  const a = index > 0 ? frames[index - 1] : b;
  if (!a.valid || !b.valid || b.t - a.t > 0.45) return null;
  const fraction = b.t === a.t ? 0 : (time - a.t) / (b.t - a.t);
  const value = (key: "x" | "y" | "w" | "h") =>
    a[key] + (b[key] - a[key]) * fraction;
  const result: ARFrame = {
    t: time,
    x: value("x"),
    y: value("y"),
    w: value("w"),
    h: value("h"),
    valid: true,
  };
  if (
    ![result.x, result.y, result.w, result.h].every(Number.isFinite) ||
    result.w < 0.01 ||
    result.h < 0.015 ||
    result.x < 0 ||
    result.y < 0 ||
    result.x + result.w > 0.98 ||
    result.y + result.h > 0.98
  )
    return null;
  return result;
}

// Private local preview stays outside the recording, never on a video vehicle.
// Public theme and public sticker are independent; neither grants the other.
export function getOwnHUDExpression(
  state: DemoState,
  layer: DemoState["hudLayer"]
) {
  const hiddenReason =
    state.vehicle === "takeover"
      ? "接管模拟 · 本车主题与车贴已撤下"
      : state.vehicle === "unknown"
        ? "车辆状态未知 · 本车主题与车贴已撤下"
        : state.vehicle === "parked" && state.resumeNeeded
          ? "待手动恢复 · 本车主题与车贴已撤下"
          : state.driverId !== "self"
            ? "另一驾驶者 · 本车主题与车贴已撤下"
            : layer < 2
              ? "专注档 · 本车主题与车贴已撤下"
              : null;
  const themePublic = canSee(state.carVisibility, "nearby", false);
  const stickerPublic = state.stickerPublic;
  const theme =
    !hiddenReason
      ? (skins.find(skin => skin.id === state.skin) ?? null)
      : null;
  const sticker =
    !hiddenReason && state.drivingSticker.trim()
      ? getDigitalSticker(state.drivingSticker)
      : null;
  return {
    theme,
    sticker,
    publicTheme: themePublic ? theme : null,
    publicSticker: stickerPublic ? sticker : null,
    hiddenReason,
    themeStatus: !themePublic
      ? "主题未对外公开"
      : hiddenReason
        ? "主题已授权 · 当前撤下"
        : theme
          ? "主题已对外公开"
          : "未选择有效主题",
    stickerStatus: !stickerPublic
      ? "车贴未对外公开"
      : hiddenReason
        ? "车贴已授权 · 当前撤下"
        : sticker
          ? "车贴已对外公开 · 用户自述"
          : "车贴为空 · 当前不显示",
  };
}

export function getARMarkers(
  state: DemoState,
  layer: DemoState["hudLayer"],
  time: number,
  bindings = true,
  stickerOverrides?: Record<string, string>
): ARMarker[] {
  if (
    !bindings ||
    layer < 2 ||
    state.vehicle === "unknown" ||
    state.vehicle === "takeover" ||
    state.driverId !== "self" ||
    (state.vehicle === "parked" && state.resumeNeeded)
  )
    return [];
  for (const track of arTracks) {
    const frame = sampleARTrack(track, time);
    if (!frame) continue;
    const spot = getSpot(state, track.cardId);
    if (
      !spot ||
      spot.card.id === "self" ||
      !spot.presencePublic ||
      !spot.card.stickerPublic ||
      !spot.card.drivingSticker.trim() ||
      !canSee(spot.card.carVisibility, "nearby", false)
    )
      continue;
    // Overrides are fictional display copy only, never a new identity or permission.
    // Require the original public sticker AND a currently valid track first.
    const override = stickerOverrides?.[spot.card.id]?.trim();
    const sticker = getDigitalSticker(override || spot.card.drivingSticker);
    return [
      {
        trackId: track.id,
        cardId: spot.card.id,
        title: track.title,
        alias: spot.card.carAlias,
        presence: presenceText[spot.presence],
        sticker: sticker.hudText,
        symbol: sticker.symbol,
        ...(layer === 3 && state.vehicle === "parked"
          ? { topic: spot.card.carHooks[0] }
          : {}),
        x: frame.x,
        y: frame.y,
        w: frame.w,
        h: frame.h,
      },
    ];
  }
  return [];
}

export function videoRect(width: number, height: number) {
  const scale = Math.min(width / AR_WIDTH, height / AR_HEIGHT);
  return {
    x: (width - AR_WIDTH * scale) / 2,
    y: (height - AR_HEIGHT * scale) / 2,
    width: AR_WIDTH * scale,
    height: AR_HEIGHT * scale,
  };
}
