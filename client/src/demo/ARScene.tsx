import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  Heart,
  Smile,
  Music,
  Clock3,
  Camera,
  MoveHorizontal,
  Lightbulb,
  CircleAlert,
  HandHelping,
} from "lucide-react";
import {
  AR_DURATION,
  AR_POSTER_URL,
  AR_VIDEO_URL,
  arTracks,
  getARMarkers,
  getOwnHUDExpression,
  videoRect,
  type ARMarker,
} from "./ar";
import type { DemoState } from "./model";
import { digitalStickers } from "./stickers";
import "./ar.css";

export type ARSceneProps = {
  state: DemoState;
  layer: DemoState["hudLayer"];
  restricted: boolean;
  warning: string | null;
  onActiveCard: (id: string | null) => void;
  stickerOverrides?: Record<string, string>;
};

type Size = { width: number; height: number };
type MarkerLayout = {
  box: { x: number; y: number; width: number; height: number };
  label: { x: number; y: number; width: number; height: number };
  corner: number;
  small: boolean;
  leader: string;
};

const PREVIEW_TIME = 2;
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

function clock(time: number) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(time) ? time : 0));
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

// SVG text stays in CSS pixels. Bound its width without shrinking on phones.
function shortText(text: string, width: number, fontSize: number) {
  const characters = Array.from(text);
  const budget = Math.max(0, width - fontSize);
  let used = 0;
  let result = "";
  for (const character of characters) {
    const advance = /[\u0020-\u007e]/.test(character)
      ? fontSize * 0.62
      : fontSize;
    if (used + advance > budget) return `${result}…`;
    used += advance;
    result += character;
  }
  return result;
}

const stickerFontSize = 12;
const textAdvance = (text: string, fontSize: number) =>
  Array.from(text).reduce(
    (width, character) =>
      width + (/[^\u0020-\u007e]/.test(character) ? fontSize : fontSize * 0.62),
    0
  );

export function markerMeaning(marker: ARMarker): string {
  if (marker.symbol === "help") return "身份自述 · 未核验";
  if (marker.symbol === "rookie") return "新手 / 实习";
  if (marker.symbol === "light" || marker.symbol === "distance")
    return "礼貌提醒";
  if (marker.sticker === "辅助驾驶中，请勿打扰")
    return "用户自述 · 非ADAS车况";
  if (marker.sticker === "通勤赶时间，请多包涵")
    return "通勤自述 · 不赋路权";
  return (
    digitalStickers.find(sticker => sticker.hudText === marker.sticker)
      ?.category ?? "个性表达"
  );
}

export function layoutMarker(
  marker: ARMarker,
  size: Size
): MarkerLayout | null {
  if (size.width <= 0 || size.height <= 0) return null;
  if (![marker.x, marker.y, marker.w, marker.h].every(Number.isFinite))
    return null;
  if (
    marker.w <= 0 ||
    marker.h <= 0 ||
    marker.x < 0 ||
    marker.y < 0 ||
    marker.x + marker.w > 1 ||
    marker.y + marker.h > 1
  )
    return null;
  const rect = videoRect(size.width, size.height);
  const box = {
    x: rect.x + marker.x * rect.width,
    y: rect.y + marker.y * rect.height,
    width: marker.w * rect.width,
    height: marker.h * rect.height,
  };
  const labelWidth = Math.min(
    196,
    Math.max(140, textAdvance(marker.sticker, stickerFontSize) + 44),
    rect.width - 16
  );
  const labelHeight = 43;
  if (labelWidth < 64 || box.width < 2 || box.height < 2) return null;
  // Never truncate the identity/meaning into an apparent verified service claim.
  // Keep the font readable; if the full short sticker cannot fit, withdraw it.
  if (
    shortText(marker.sticker, labelWidth - 30, stickerFontSize) !==
    marker.sticker
  )
    return null;
  // Reserve the upper 35% for road signs / native data, and keep source corners free.
  const safeTop = rect.y + rect.height * 0.35;
  const safeBottom = rect.y + rect.height * 0.9 - labelHeight;
  if (safeBottom < safeTop) return null;
  // Keep the label wholly beside the vehicle rather than across its roof/horizon.
  const left = box.x - labelWidth - 12;
  const right = box.x + box.width + 12;
  const labelX =
    left >= rect.x + 8
      ? left
      : right + labelWidth <= rect.x + rect.width - 8
        ? right
        : null;
  if (labelX === null) return null;
  const labelY = clamp(box.y - labelHeight - 12, safeTop, safeBottom);
  const label = {
    x: labelX,
    y: labelY,
    width: labelWidth,
    height: labelHeight,
  };
  const anchorX = box.x + box.width * 0.35;
  const labelAnchorX = clamp(anchorX, label.x + 9, label.x + label.width - 9);
  return {
    box,
    label,
    corner: Math.min(10, Math.max(2.5, Math.min(box.width, box.height) * 0.17)),
    small: Math.min(box.width, box.height) < 35,
    leader: `${anchorX},${box.y} ${labelAnchorX},${label.y + label.height + 4} ${labelAnchorX},${label.y + label.height}`,
  };
}

function cornerPath({ box: b, corner: c }: MarkerLayout) {
  const right = b.x + b.width;
  const bottom = b.y + b.height;
  return [
    `M${b.x},${b.y + c}V${b.y}H${b.x + c}`,
    `M${right - c},${b.y}H${right}V${b.y + c}`,
    `M${right},${bottom - c}V${bottom}H${right - c}`,
    `M${b.x + c},${bottom}H${b.x}V${bottom - c}`,
  ].join(" ");
}

export default function ARScene({
  state,
  layer,
  restricted,
  warning,
  onActiveCard,
  stickerOverrides,
}: ARSceneProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onActiveCard);
  const playRequestRef = useRef(0);
  const timelineId = useId();
  const noteId = useId();
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [time, setTime] = useState(PREVIEW_TIME);
  const [duration, setDuration] = useState(AR_DURATION);
  const [playing, setPlaying] = useState(false);
  const [playPending, setPlayPending] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [bindings, setBindings] = useState(true);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  const syncTime = useCallback(() => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.currentTime)) setTime(video.currentTime);
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const measure = () => {
      const bounds = scene.getBoundingClientRect();
      setSize(previous =>
        previous.width === bounds.width && previous.height === bounds.height
          ? previous
          : { width: bounds.width, height: bounds.height }
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);

  // Keep only the currently displayed frame time, never a history of road users.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playing || mediaError) return;
    let cancelled = false;
    let frameHandle: number | undefined;
    let animationHandle: number | undefined;
    if (typeof video.requestVideoFrameCallback === "function") {
      const nextFrame: VideoFrameRequestCallback = (_now, metadata) => {
        if (cancelled) return;
        if (!video.seeking && Number.isFinite(metadata.mediaTime))
          setTime(metadata.mediaTime);
        frameHandle = video.requestVideoFrameCallback(nextFrame);
      };
      frameHandle = video.requestVideoFrameCallback(nextFrame);
    } else {
      const nextFrame = () => {
        if (cancelled) return;
        if (!video.seeking) syncTime();
        animationHandle = window.requestAnimationFrame(nextFrame);
      };
      animationHandle = window.requestAnimationFrame(nextFrame);
    }
    return () => {
      cancelled = true;
      if (frameHandle !== undefined)
        video.cancelVideoFrameCallback(frameHandle);
      if (animationHandle !== undefined)
        window.cancelAnimationFrame(animationHandle);
    };
  }, [playing, mediaError, syncTime]);

  const candidate =
    !restricted && mediaReady && !mediaError && !seeking
      ? (getARMarkers(state, layer, time, bindings, stickerOverrides)[0] ??
        null)
      : null;
  const layout = candidate ? layoutMarker(candidate, size) : null;
  const marker = layout ? candidate : null;
  const activeCardId = marker?.cardId ?? null;

  useLayoutEffect(() => {
    callbackRef.current = onActiveCard;
    onActiveCard(activeCardId);
  }, [activeCardId, onActiveCard]);

  useEffect(
    () => () => {
      playRequestRef.current += 1;
      callbackRef.current(null);
    },
    []
  );

  function seekTo(next: number, pause = false) {
    const video = videoRef.current;
    if (!video || !mediaReady || mediaError) return;
    playRequestRef.current += 1;
    setPlayPending(false);
    if (pause) video.pause();
    setPlaybackNotice(null);
    const target = clamp(next, 0, duration);
    try {
      video.currentTime = target;
      setTime(target);
      setSeeking(video.seeking);
    } catch {
      syncTime();
      setPlaybackNotice("暂时无法定位到该时刻，请等待视频载入后再试。");
    }
  }

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video || !mediaReady || mediaError) return;
    if (!video.paused) {
      playRequestRef.current += 1;
      video.pause();
      syncTime();
      return;
    }
    const request = ++playRequestRef.current;
    setPlayPending(true);
    setPlaybackNotice(null);
    try {
      await video.play();
    } catch {
      if (playRequestRef.current === request) {
        setPlaying(false);
        syncTime();
        setPlaybackNotice(
          "浏览器未允许播放，请再次点击播放；仍可拖动时间条评审标注。"
        );
      }
    } finally {
      if (playRequestRef.current === request) setPlayPending(false);
    }
  }

  function onMediaError() {
    playRequestRef.current += 1;
    videoRef.current?.pause();
    setMediaError(true);
    setMediaReady(false);
    setPlaying(false);
    setPlayPending(false);
    setSeeking(false);
    setBuffering(false);
    setPlaybackNotice(null);
  }

  function onFrameAvailable() {
    const video = videoRef.current;
    if (!video || mediaError) return;
    setMediaReady(video.readyState >= 2);
    setSeeking(video.seeking);
    setBuffering(false);
    if (video.paused) syncTime();
  }

  const rect = videoRect(size.width, size.height);
  const StickerIcon = marker
    ? {
        heart: Heart,
        smile: Smile,
        music: Music,
        clock: Clock3,
        camera: Camera,
        distance: MoveHorizontal,
        light: Lightbulb,
        rookie: CircleAlert,
        help: HandHelping,
      }[marker.symbol]
    : Smile;
  const secondLine = marker ? markerMeaning(marker) : "";
  const unavailable = !mediaReady || mediaError;
  const ownExpression = getOwnHUDExpression(state, layer);
  const status = mediaError
    ? "实景视频不可用：可能是媒体地址、网络或格式问题。身份标注与车卡接续已清除；没有模拟跟踪替代画面。"
    : seeking
      ? "正在定位视频帧，身份标注暂时收起…"
      : !mediaReady
        ? "正在载入实景视频，将暂停在 00:02 供评审…"
        : buffering
          ? "视频正在缓冲，保留当前录制画面。"
          : playing
            ? "正在播放录制实景 · 无音轨"
            : "已暂停录制画面 · 暂停不代表车辆已停稳";

  return (
    <div className="ar-player">
      <div
        ref={sceneRef}
        className={`hud-scene hud-layer-${layer} ar-scene${restricted ? " hud-scene-restricted" : ""}`}
        aria-label="AR-HUD 录制实景展示面，保留完整原生车速、ADAS 与来源信息；不含操作控件"
      >
        <video
          ref={videoRef}
          className="ar-video"
          style={
            size.width > 0 && size.height > 0
              ? {
                  left: rect.x,
                  top: rect.y,
                  width: rect.width,
                  height: rect.height,
                }
              : undefined
          }
          src={AR_VIDEO_URL}
          poster={AR_POSTER_URL}
          preload="auto"
          muted
          playsInline
          controls={false}
          disablePictureInPicture
          aria-label="连续道路行驶录制视频，无音轨；画面车速不是共享车辆状态"
          aria-describedby={noteId}
          onLoadedMetadata={event => {
            const video = event.currentTarget;
            video.muted = true;
            video.pause();
            setMediaError(false);
            const length =
              Number.isFinite(video.duration) && video.duration > 0
                ? video.duration
                : AR_DURATION;
            setDuration(length);
            const target = Math.min(PREVIEW_TIME, length);
            try {
              video.currentTime = target;
              setTime(target);
            } catch {
              syncTime();
              setPlaybackNotice(
                "视频已载入，但首段定位尚未完成；可使用时间条定位。"
              );
            }
            setSeeking(video.seeking);
            setMediaReady(video.readyState >= 2);
          }}
          onLoadedData={onFrameAvailable}
          onCanPlay={onFrameAvailable}
          onSeeking={() => {
            setSeeking(true);
            syncTime();
          }}
          onSeeked={onFrameAvailable}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => {
            setPlaying(true);
            setBuffering(false);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            syncTime();
          }}
          onEnded={() => {
            setPlaying(false);
            syncTime();
          }}
          onTimeUpdate={event => {
            if (event.currentTarget.paused) syncTime();
          }}
          onError={onMediaError}
          onEmptied={() => {
            setMediaReady(false);
            setPlaying(false);
            setSeeking(false);
            setTime(PREVIEW_TIME);
          }}
        />
        {marker && layout && (
          <svg
            className="ar-overlay"
            viewBox={`0 0 ${size.width} ${size.height}`}
            width={size.width}
            height={size.height}
            aria-hidden="true"
          >
            <g className="ar-marker">
              <path
                className={`ar-corners${layout.small ? " ar-corners-small" : ""}`}
                d={cornerPath(layout)}
              />
              <polyline className="ar-leader" points={layout.leader} />
              <g
                className="ar-marker-label"
                transform={`translate(${layout.label.x} ${layout.label.y})`}
              >
                <title>{`${marker.sticker} · ${marker.alias} · ${secondLine}；虚构演练绑定，非原车身份`}</title>
                <rect
                  width={layout.label.width}
                  height={layout.label.height}
                  rx="4"
                />
                <StickerIcon
                  x="7"
                  y="5"
                  width="12"
                  height="12"
                  strokeWidth={1.5}
                />
                <text
                  className="ar-marker-alias"
                  style={{ fontSize: stickerFontSize }}
                  x="24"
                  y="16"
                >
                  {marker.sticker}
                </text>
                <text className="ar-marker-presence" x="8" y="33">
                  {shortText(secondLine, layout.label.width - 16, 11)}
                </text>
              </g>
            </g>
          </svg>
        )}
      </div>

      <aside
        className="ar-own-edge"
        aria-label="本车边缘安全信息区，不覆盖原片、不绑定视频车辆"
      >
        <div className="ar-own-edge-heading">
          <strong>本车边缘安全信息区</strong>
          <span>我的当前装扮 · 仅本机预览 · 不绑定视频车辆</span>
        </div>
        {ownExpression.hiddenReason ? (
          <p className="ar-own-withdrawn" role="status">
            {ownExpression.hiddenReason}
          </p>
        ) : (
          <div className="ar-own-expression">
            <div className="ar-own-theme" data-own-theme={ownExpression.theme?.id}>
              {ownExpression.theme?.image && (
                <img
                  key={ownExpression.theme.id}
                  src={ownExpression.theme.image}
                  alt={`本车当前车衣：${ownExpression.theme.label}`}
                  onError={event => {
                    event.currentTarget.hidden = true;
                  }}
                />
              )}
              <span>
                <small>我的主题</small>
                <strong>{ownExpression.theme?.label ?? "主题未显示"}</strong>
              </span>
            </div>
            <div className="ar-own-sticker">
              <Clock3 size={13} aria-hidden="true" />
              <span>
                <small>我的数字车贴 · 用户自述</small>
                <strong>{ownExpression.sticker?.hudText ?? "车贴未显示"}</strong>
              </span>
            </div>
          </div>
        )}
        <p className="ar-own-permissions" role="status">
          {ownExpression.themeStatus}；{ownExpression.stickerStatus}。
        </p>
      </aside>

      <div
        className="ar-control-panel"
        aria-label="录制实景原型控制面，不是车端控件"
      >
        <div className="ar-heading">
          <strong>AR-HUD / 录制实景</strong>
          <span className="ar-state-separation">录制画面≠车辆状态</span>
        </div>
        <p className="ar-permanent-note" id={noteId}>
          标注是虚构演练，非原车身份。原生警告优先；原视频车速、ADAS
          与来源信息保持原样，不接入共享车辆状态。
        </p>
        {warning && (
          <p className="ar-warning" role="status">
            {warning}
          </p>
        )}
        <p
          className={`ar-media-status${mediaError ? " ar-media-error" : ""}`}
          role="status"
          aria-live="polite"
        >
          {status}
        </p>
        {playbackNotice && (
          <p className="ar-playback-notice" role="status">
            {playbackNotice}
          </p>
        )}

        <div className="ar-transport">
          <button
            type="button"
            className="ar-play-button"
            disabled={unavailable || playPending}
            onClick={togglePlayback}
            aria-label={playing ? "暂停录制视频" : "播放录制视频"}
          >
            {playPending ? "准备播放…" : playing ? "暂停" : "播放"}
          </button>
          <button
            type="button"
            className="ar-reset-button"
            disabled={unavailable}
            onClick={() => seekTo(PREVIEW_TIME, true)}
            aria-label="暂停并回到录制视频第 2 秒"
          >
            回到 00:02
          </button>
          <span className="ar-time" aria-hidden="true">
            {clock(time)} / {clock(duration)}
          </span>
        </div>
        <label className="ar-timeline-label" htmlFor={timelineId}>
          录制时间
        </label>
        <input
          id={timelineId}
          className="ar-timeline"
          type="range"
          min="0"
          max={duration}
          step="0.01"
          value={clamp(time, 0, duration)}
          disabled={unavailable}
          onChange={event => seekTo(Number(event.currentTarget.value))}
          aria-label="定位录制视频时间"
          aria-valuetext={`${clock(time)}，总长 ${clock(duration)}`}
        />

        <div
          className="ar-segments"
          role="group"
          aria-label="定位三个离线跟踪演练片段"
        >
          {arTracks.slice(0, 3).map(track => (
            <button
              type="button"
              key={track.id}
              disabled={unavailable}
              onClick={() => seekTo(track.start, true)}
              aria-label={`定位并暂停：${track.title}，从 ${clock(track.start)} 开始`}
            >
              <span>{clock(track.start)}</span>
              {track.title}
            </button>
          ))}
          {arTracks.length === 0 && (
            <span className="ar-track-pending">
              离线跟踪数据尚未载入；不会生成身份标注。
            </span>
          )}
        </div>
        <div className="ar-binding-row">
          <button
            type="button"
            className="ar-binding-toggle"
            aria-pressed={!bindings}
            aria-label="关闭演练绑定，仅显示无身份现实"
            onClick={() => setBindings(value => !value)}
          >
            关闭演练绑定{!bindings ? " · 已开启" : ""}
          </button>
          <span className="ar-active-status" role="status" aria-live="polite">
            {!bindings
              ? "无身份现实 · 不显示车卡映射"
              : restricted
                ? "状态受限 · 身份标注与车卡接续已收起"
                : marker
                  ? `虚构车贴：${marker.sticker} · ${secondLine}`
                  : "当前无有效且获许可的演练目标"}
          </span>
        </div>
        <p className="ar-method-note">
          离线 CSRT 跟踪 + 人工初始化对象 +
          虚构车卡映射；不是实车光学标定、真实用户身份识别或实时感知。播放器暂停仅供评审，不证明车辆停稳。原型播放控件在驾驶模拟时仍可见。
        </p>
      </div>
    </div>
  );
}
