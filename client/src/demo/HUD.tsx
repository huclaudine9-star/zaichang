import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Eye,
  Layers3,
  Navigation,
  ParkingCircle,
  Smartphone,
  Waves,
} from "lucide-react";
import { getActivity, type DemoProps, type DemoState } from "./model";
import { canSee } from "./cards";
import { getSpot } from "./nearby";
import ARScene from "./ARScene";
import { getOwnHUDExpression } from "./ar";
import { getDigitalSticker } from "./stickers";
import "./hud.css";
import "./hud-ar.css";

const densities = [
  { value: 1, name: "专注", note: "必要信息，现实留白", Icon: Eye },
  { value: 2, name: "附近", note: "车旁一句数字车贴", Icon: Waves },
  {
    value: 3,
    name: "驻车增强",
    note: "停稳后，再看一起做什么",
    Icon: ParkingCircle,
  },
] as const;

export const hudStickerPresets: {
  id: string;
  label: string;
  example: string;
  meaning: string;
  overrides: Record<string, string>;
}[] = [
  {
    id: "high-beam",
    label: "趣味远光",
    example: "请把远光用在投资上",
    meaning: "幽默的礼貌提醒",
    overrides: {
      "camp-host": "请把远光用在投资上",
      "family-host": "前途很亮，不用远光",
      "snow-host": "关闭远光，人人有责",
    },
  },
  {
    id: "rookie",
    label: "新手礼让",
    example: "新手在线，请多关照",
    meaning: "新手 / 实习与车距",
    overrides: {
      "camp-host": "新手在线，请多关照",
      "family-host": "实习驾驶员，路上请善待我",
      "snow-host": "请保持车距，给彼此一点空间",
    },
  },
  {
    id: "help",
    label: "互助自述",
    example: "军人自述，愿普通协助",
    meaning: "仅自述，非资质或服务承诺",
    overrides: {
      "camp-host": "军人自述，愿普通协助",
      "family-host": "邻里自述，愿普通协助",
      "snow-host": "军人自述，愿普通协助",
    },
  },
  {
    id: "commute",
    label: "今天上班很急",
    example: "通勤赶时间，请多包涵",
    meaning: "通勤自述，不要求让路或赋予道路优先",
    overrides: {
      "camp-host": "通勤赶时间，请多包涵",
      "family-host": "通勤赶时间，请多包涵",
      "snow-host": "通勤赶时间，请多包涵",
    },
  },
  {
    id: "assisted",
    label: "辅助驾驶自述",
    example: "辅助驾驶中，请勿打扰",
    meaning: "用户自述 / 演练，非真实ADAS状态；驾驶者仍须注意道路",
    overrides: {
      "camp-host": "辅助驾驶中，请勿打扰",
      "family-host": "辅助驾驶中，请勿打扰",
      "snow-host": "辅助驾驶中，请勿打扰",
    },
  },
];

export function displayLayer(state: DemoState): DemoState["hudLayer"] {
  if (
    state.vehicle === "unknown" ||
    state.vehicle === "takeover" ||
    state.driverId !== "self" ||
    (state.vehicle === "parked" && state.resumeNeeded)
  )
    return 1;
  if (state.vehicle === "driving") return state.hudLayer === 1 ? 1 : 2;
  return state.hudLayer;
}

export default function HUD({
  state,
  dispatch,
  notify,
  setPhonePage,
}: DemoProps) {
  const [activeARCard, setActiveARCard] = useState<string | null>(null);
  const [stickerPresetIndex, setStickerPresetIndex] = useState(0);
  const stickerPreset = hudStickerPresets[stickerPresetIndex];
  const layer = displayLayer(state);
  const safelyParked = state.vehicle === "parked" && !state.resumeNeeded;
  const waitingToResume = state.vehicle === "parked" && state.resumeNeeded;
  const restricted =
    state.vehicle === "unknown" ||
    state.vehicle === "takeover" ||
    state.driverId !== "self" ||
    waitingToResume;
  const showNearby = layer >= 2 && !restricted;
  const candidate = activeARCard ? getSpot(state, activeARCard) : undefined;
  const selectedSpot =
    candidate &&
    canSee(candidate.card.carVisibility, "nearby", false) &&
    candidate.presencePublic &&
    candidate.card.stickerPublic &&
    candidate.card.drivingSticker.trim() &&
    candidate.card.id !== "self"
      ? candidate
      : undefined;
  const ownExpression = getOwnHUDExpression(state, layer);
  const destination =
    state.navigation === "accepted"
      ? getActivity(state, state.selected)
      : undefined;
  const canContinue = safelyParked && showNearby && Boolean(selectedSpot);
  const warning =
    state.vehicle === "takeover"
      ? "接管模拟 · 原生警告优先"
      : state.vehicle === "unknown"
        ? "车辆状态未知 · 附近线索已收起"
        : waitingToResume
          ? "待手动恢复 · 附近线索已收起"
          : state.driverId !== "self"
            ? "另一驾驶者 · 本车表达与附近线索已收起"
            : null;

  function changeDensity(value: DemoState["hudLayer"]) {
    if (restricted && value !== 1) return;
    if (!safelyParked && value === 3) return;
    dispatch({ type: "patch", data: { hudLayer: value } });
  }
  function continueOnPhone() {
    if (!canContinue || !selectedSpot) return;
    dispatch({
      type: "patch",
      data: {
        selectedCard: selectedSpot.card.id,
        cardKind: "car",
        cardAudience: "nearby",
        cardReturn: { page: "nearby" },
        handoff: { to: "phone", page: "cardview", label: "AR演练车卡" },
      },
    });
    setPhonePage("cardview");
    notify("已接续虚构演练车卡到手机；不是视频车辆的真实身份，也未发送邀请。");
  }

  return (
    <section className="hud hud-ar" aria-label="在场 AR-HUD · 实景视频概念原型">
      <ARScene
        state={state}
        layer={layer}
        restricted={restricted}
        warning={warning}
        onActiveCard={setActiveARCard}
        stickerOverrides={stickerPreset.overrides}
      />
      <div className="ar-context" aria-label="演示状态摘要，不是道路实测数据">
        <div>
          <span>
            <Navigation size={14} /> 公共目标演练
          </span>
          <strong>{destination?.place ?? "未设置公共目标"}</strong>
          <small>
            {destination
              ? "仅模拟回执，不是该道路真实导航"
              : "不生成路线 · 留白给现实"}
          </small>
        </div>
        <div>
          <span>
            <Waves size={14} /> 本车表达许可 · 分别控制
          </span>
          <strong>
            {ownExpression.hiddenReason ?? "本机预览不等于对外公开"}
          </strong>
          <small>{ownExpression.themeStatus}；{ownExpression.stickerStatus}</small>
        </div>
      </div>
      <div className="hud-controls" aria-label="原型演示控制面，不是车辆硬件">
        <div className="hud-controls-heading">
          <div>
            <span className="hud-control-eyebrow">
              <Layers3 size={14} /> AR-HUD / PROTOTYPE CONTROLS
            </span>
            <h2>我的主题在边缘，路过的表达留一句。</h2>
          </div>
          <span className="hud-control-tag">视频域跟踪 · 非实车光学标定</span>
        </div>
        <div
          className="hud-sticker-presets"
          aria-label="道路外的虚构车贴演练控制"
        >
          <div className="hud-control-label">
            <span>虚构车贴演练 / PERSONALITY</span>
            <span>非视频真实身份</span>
          </div>
          <p className="hud-sticker-preset-boundary">
            这里切换的是虚构文案，不是实车行驶操作；不发送提醒、不控制远光，也不修改本车车贴、公开许可或资源能力。
            本车主题与车贴来自手机 / 中控的同一份设置，不因选择演练预设自动改变。
          </p>
          <div
            className="hud-sticker-preset-options"
            role="group"
            aria-label="五种虚构车贴预设"
          >
            {hudStickerPresets.map((preset, index) => (
              <button
                key={preset.id}
                type="button"
                className="hud-sticker-preset-button"
                aria-pressed={stickerPresetIndex === index}
                onClick={() => setStickerPresetIndex(index)}
              >
                <span>{preset.label}</span>
                <strong>{preset.example}</strong>
                <small>{preset.meaning}</small>
              </button>
            ))}
          </div>
          <p
            className="hud-sticker-preset-status"
            role="status"
            aria-live="polite"
          >
            当前演练：{stickerPreset.label}
            。只在有效且获公开许可的锚点旁显示一句车贴；自述不核验身份，不代表医疗或救援资质，也不承诺服务。
            {stickerPreset.meaning}。通勤不要求让路、不赋予路权；辅助驾驶仅为用户自述 / 演练，不获取真实ADAS状态，也不表示驾驶者可脱离注意。
          </p>
        </div>
        <div className="hud-control-grid">
          <div className="hud-density-control">
            <div className="hud-control-label">
              <span>在场自定义密度</span>
              <span>当前：{densities[layer - 1].name}</span>
            </div>
            <div
              className="hud-density-options"
              role="group"
              aria-label="在场三档信息密度，非 BMW 原版五级"
            >
              {densities.map(({ value, name, note, Icon }) => {
                const disabled =
                  (restricted && value > 1) || (!safelyParked && value === 3);
                return (
                  <button
                    key={value}
                    className={`hud-density-button${layer === value ? " hud-density-active" : ""}`}
                    aria-pressed={layer === value}
                    disabled={disabled}
                    onClick={() => changeDensity(value)}
                    title={disabled ? "当前车辆状态不开放此密度" : note}
                  >
                    <span className="hud-density-button-top">
                      <Icon size={17} />
                      <span className="hud-density-index">0{value}</span>
                      {layer === value && (
                        <Check size={14} className="hud-density-check" />
                      )}
                    </span>
                    <strong>{name}</strong>
                    <small>{note}</small>
                  </button>
                );
              })}
            </div>
            <p className="hud-control-note" role="status">
              {restricted
                ? "当前强制专注；撤下附近线索。"
                : state.vehicle === "driving"
                  ? "驾驶最多「附近」档；不开放互动或完整卡片。"
                  : "停稳且已恢复，可选驻车增强。"}
              {state.hudLayer !== layer && " 原密度偏好保留，展示已限幅。"}
            </p>
            {waitingToResume && (
              <button
                className="hud-resume-button"
                onClick={() => {
                  if (state.vehicle !== "parked" || !state.resumeNeeded) return;
                  dispatch({ type: "resume" });
                  notify("已手动恢复驻车体验，仅为本地演示。");
                }}
              >
                <ParkingCircle size={16} />
                手动恢复驻车体验
                <ArrowUpRight size={16} />
              </button>
            )}
          </div>
          <div className="hud-phone-continuation">
            <div className="hud-control-label">
              <span>停稳后，再认识多一点</span>
              <Smartphone size={16} />
            </div>
            {showNearby && selectedSpot ? (
              <div className="ar-selected-card">
                <strong>
                  {
                    getDigitalSticker(
                      stickerPreset.overrides[selectedSpot.card.id] ??
                        selectedSpot.card.drivingSticker
                    ).hudText
                  }
                </strong>
                <span>
                  虚构演练车贴 · 手机接续查看原演示车卡，不保存预设身份
                </span>
              </div>
            ) : (
              <p className="hud-continuation-empty">
                {restricted
                  ? "附近线索已收起，手机接续暂停。"
                  : "有效演练锚点出现后，停稳可接续手机。"}
              </p>
            )}
            <button
              className="hud-phone-button"
              disabled={!canContinue}
              onClick={continueOnPhone}
            >
              <Smartphone size={17} />
              去手机认识车与主人
              <ArrowUpRight size={17} />
            </button>
            <p className="hud-control-note">
              关闭绑定或跟踪无效时不保留接续对象。播放暂停不是驻车确认，也不自动保存路过轨迹。
            </p>
          </div>
        </div>
        <div className="hud-boundary-note">
          <Eye size={15} />
          <p>
            视频车辆不是在场用户。人工指定初始对象后做离线CSRT跟踪，再叠加虚构授权车卡；不识别车牌、不推断真实意愿，不把屏幕坐标当世界距离。
          </p>
        </div>
        <details className="hud-reference">
          <summary>AR内容与技术边界</summary>
          <p>
            借鉴BMW
            Dee的真实世界叠加方式。专注档无主题与身份标注；附近档只留一个对象的一句数字车贴与意义分类，礼貌提醒、新手和身份自述不以聊天为主体；长句无法安全排布则撤下，停稳后再接续手机。本车主题只在原片外的安全边缘小签作本机预览，私有时也可看自己，但不代表对外公开；不给道路换皮、不套给视频车辆。对外主题按车衣公开范围、车贴按独立车贴许可。车贴是自愿表达，不向真实后车广播，也不赋予路权；驾驶中没有点赞或发送提醒操作。
          </p>
          <p>
            当前实现是录制视频内的对象轨迹与锚点显示，不是实时摄像、OEM接入、光学标定或真实匿名身份映射。原生车速、ADAS提示与来源水印保留，不属于在场功能。BMW五级事实与本产品三档密度分别记录，不宣称L3已经安全开放。
          </p>
        </details>
      </div>
    </section>
  );
}
