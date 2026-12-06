import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Eye,
  Layers3,
  MapPin,
  Navigation,
  ParkingCircle,
  ShieldAlert,
  Smartphone,
  Waves,
} from "lucide-react";
import { activities, type DemoProps, type DemoState } from "./model";
import { canSee, hasCardMembership } from "./cards";
import { parkingCards, type Presence } from "./nearby";
import "./hud.css";

const BACKGROUND =
  "/manus-storage/public/async-images/s6XUaoi8LQU4oWZF7uXapH/image-1.webp";

const densities = [
  { value: 1, name: "专注", note: "必要信息，现实留白", Icon: Eye },
  { value: 2, name: "附近", note: "少量授权状态与车卡话题", Icon: Waves },
  { value: 3, name: "驻车增强", note: "停稳后，接续手机", Icon: ParkingCircle },
] as const;

const shortPresence: Record<Presence, string> = {
  愿意聊车: "愿意聊车",
  安静在场: "安静在场",
  "行程紧张，暂不互动": "暂不互动",
  需要普通帮助: "普通帮助",
};

// Rendering is constrained immediately; a retained density preference never
// opens a restricted display. The old driving resume lock is NOT a HUD lock.
function displayLayer(state: DemoState): DemoState["hudLayer"] {
  if (
    state.vehicle === "unknown" ||
    state.vehicle === "takeover" ||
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
  const [backgroundUnavailable, setBackgroundUnavailable] = useState(false);
  const layer = displayLayer(state);
  const safelyParked = state.vehicle === "parked" && !state.resumeNeeded;
  const waitingToResume = state.vehicle === "parked" && state.resumeNeeded;
  const restricted =
    state.vehicle === "unknown" ||
    state.vehicle === "takeover" ||
    waitingToResume;
  const showNearby = layer >= 2 && !restricted;
  const spots = parkingCards(state)
    .filter(
      spot =>
        spot.card.id !== "self" &&
        canSee(
          spot.card.carVisibility,
          "nearby",
          hasCardMembership(state, spot.card)
        )
    )
    .slice(0, 2);
  const selectedSpot =
    spots.find(spot => spot.card.id === state.selectedNearby) ?? spots[0];
  const ownPresenceVisible =
    showNearby && state.presencePublic && state.driverId === "self";
  const destination =
    state.navigation === "accepted"
      ? activities.find(activity => activity.id === state.selected)
      : undefined;
  const canContinue = safelyParked && showNearby && Boolean(selectedSpot);
  const warning =
    state.vehicle === "takeover"
      ? "接管模拟 · 请优先关注车辆原生警告"
      : state.vehicle === "unknown"
        ? "车辆状态未知 · 附近线索已收起"
        : waitingToResume
          ? "已停稳，待手动恢复 · 附近线索已收起"
          : null;
  const vehicleLabel =
    state.vehicle === "driving"
      ? "驾驶模拟"
      : state.vehicle === "parked"
        ? "驻车模拟"
        : state.vehicle === "takeover"
          ? "接管模拟"
          : "状态未知";

  function changeDensity(value: DemoState["hudLayer"]) {
    if (restricted && value !== 1) return;
    if (!safelyParked && value === 3) return;
    dispatch({ type: "patch", data: { hudLayer: value } });
  }

  function continueOnPhone() {
    // Recheck the current vehicle and audience at the action boundary.
    if (!canContinue || !selectedSpot) return;
    dispatch({
      type: "patch",
      data: {
        selectedCard: selectedSpot.card.id,
        cardKind: "car",
        cardAudience: "nearby",
        cardReturn: { page: "nearby" },
        handoff: { to: "phone", page: "cardview", label: "附近车卡" },
      },
    });
    setPhonePage("cardview");
    notify("附近车卡已本地接续到手机；未发送邀请，也未保存路过轨迹。");
  }

  return (
    <section className="hud" aria-label="在场宽幅 HUD · 受控概念原型">
      <div
        className={`hud-scene hud-layer-${layer}${restricted ? " hud-scene-restricted" : ""}${backgroundUnavailable ? " hud-scene-fallback" : ""}`}
        aria-label={`HUD 展示面，不含操作控件；当前${densities[layer - 1].name}档`}
      >
        {!backgroundUnavailable && (
          <img
            className="hud-environment"
            src={BACKGROUND}
            alt="宽幅公共停车环境概念背景；其中车辆与授权样本车卡没有现实身份对应"
            onError={() => setBackgroundUnavailable(true)}
          />
        )}
        <div className="hud-atmosphere" aria-hidden="true" />
        <div className="hud-scene-heading">
          <span className="hud-wordmark">在场<span> / </span>现实优先</span>
          <span className="hud-concept-tag">宽幅 HUD · 受控概念</span>
        </div>

        {/* This reserved native-priority edge is above every concept layer.
            It is an illustrative priority rule, not a hardware/L3 safety claim. */}
        <div className="hud-native-priority" role="status" aria-live="polite">
          <ShieldAlert size={14} aria-hidden="true" />
          <span>{warning ?? "原生警告优先 · 概念示意"}</span>
        </div>

        {backgroundUnavailable && (
          <div className="hud-background-notice" role="status">
            <Eye size={15} aria-hidden="true" />
            <span>概念背景暂不可用 · 当前为基本色回退</span>
          </div>
        )}

        {showNearby && (
          <div className="hud-place-clue">
            <span className="hud-place-label">
              <MapPin size={13} aria-hidden="true" />
              公共场所示例
            </span>
            <strong>{state.place || "公共场所未设置"}</strong>
            {ownPresenceVisible && (
              <span className="hud-own-presence">
                <span className="hud-presence-dot" aria-hidden="true" />
                我的短时状态 · {shortPresence[state.nearbyPresence]}
              </span>
            )}
          </div>
        )}

        <div className="hud-lower-region">
          {showNearby && (
            <span className="hud-sample-edge">授权状态示例·非现实配准</span>
          )}
          <div className="hud-information-band">
            <div className="hud-driving-info">
              <div className="hud-speed-row">
                <strong className="hud-speed">
                  {state.vehicle === "driving"
                    ? "30"
                    : state.vehicle === "parked"
                      ? "0"
                      : "—"}
                </strong>
                <span className="hud-speed-unit">km/h<span>车速示意</span></span>
              </div>
              <div className="hud-driving-caption">
                <span className="hud-gear">
                  {state.vehicle === "driving" ? "D" : state.vehicle === "parked" ? "P" : "—"}
                </span>
                <span>{vehicleLabel}</span>
              </div>
            </div>

            <div className="hud-destination">
              <span className="hud-band-label">
                <Navigation size={14} aria-hidden="true" />
                {destination ? "公共目标" : "下一步"}
              </span>
              <strong title={destination?.place}>
                {destination?.place ?? "未设置公共目标"}
              </strong>
              <span className="hud-band-note">
                {destination
                  ? "模拟回执·非真实导航"
                  : "不生成路线 · 留白给现实"}
              </span>
            </div>

            <div className="hud-nearby-status">
              <span className="hud-band-label">
                <Waves size={14} aria-hidden="true" />
                {showNearby ? "附近 · 自愿线索" : "现实视野"}
              </span>
              {showNearby && spots.length ? (
                <div className="hud-nearby-lines">
                  {spots.map(spot => (
                    <div className="hud-nearby-line" key={spot.card.id}>
                      <div className="hud-nearby-line-heading">
                        <strong>{spot.card.carAlias}</strong>
                        {spot.presencePublic && (
                          <span>{shortPresence[spot.presence]}</span>
                        )}
                      </div>
                      {layer === 3 && spot.card.carHooks[0] && (
                        <span className="hud-car-topic" title={spot.card.carHooks[0]}>
                          车卡话题 · {spot.card.carHooks[0]}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="hud-nearby-empty">
                  <strong>{restricted ? "附近线索已收起" : "看看现实，也很好"}</strong>
                  <span>{showNearby ? "暂无授权车卡样本" : "不展示社交内容"}</span>
                </div>
              )}
            </div>
          </div>
          <div className="hud-scene-bottom">
            <span>实时位置未知 · 非车牌识别</span>
            <span>{densities[layer - 1].name} · 展示面</span>
          </div>
        </div>
      </div>

      <div className="hud-controls" aria-label="原型演示控制面，不是车辆硬件">
        <div className="hud-controls-heading">
          <div>
            <span className="hud-control-eyebrow"><Layers3 size={14} />PROTOTYPE CONTROLS</span>
            <h2>数字少一点，现实近一点。</h2>
          </div>
          <span className="hud-control-tag">原型控制面 · 非车辆硬件</span>
        </div>

        <div className="hud-control-grid">
          <div className="hud-density-control">
            <div className="hud-control-label">
              <span>在场自定义密度</span>
              <span>当前：{densities[layer - 1].name}</span>
            </div>
            <div className="hud-density-options" role="group" aria-label="在场三档信息密度，非 BMW 原版五级">
              {densities.map(({ value, name, note, Icon }) => {
                const disabled = (restricted && value > 1) || (!safelyParked && value === 3);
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
                      <Icon size={17} aria-hidden="true" />
                      <span className="hud-density-index">0{value}</span>
                      {layer === value && <Check size={14} className="hud-density-check" aria-hidden="true" />}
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
              <Smartphone size={16} aria-hidden="true" />
            </div>
            {showNearby && spots.length > 0 ? (
              <div className="hud-card-choice" role="group" aria-label="选择接续手机的授权车卡样本">
                {spots.map(spot => (
                  <button
                    key={spot.card.id}
                    className={`hud-card-choice-button${selectedSpot?.card.id === spot.card.id ? " hud-card-choice-active" : ""}`}
                    disabled={!safelyParked}
                    aria-pressed={selectedSpot?.card.id === spot.card.id}
                    onClick={() => {
                      if (!safelyParked) return;
                      dispatch({ type: "patch", data: { selectedNearby: spot.card.id } });
                    }}
                  >
                    {spot.card.carAlias}
                    {selectedSpot?.card.id === spot.card.id && <Check size={13} aria-hidden="true" />}
                  </button>
                ))}
              </div>
            ) : (
              <p className="hud-continuation-empty">{restricted ? "附近线索已收起，手机接续暂停。" : "「附近」档可看授权车卡样本。"}</p>
            )}
            <button
              className="hud-phone-button"
              disabled={!canContinue}
              onClick={continueOnPhone}
            >
              <Smartphone size={17} aria-hidden="true" />
              去手机看完整车卡
              <ArrowUpRight size={17} aria-hidden="true" />
            </button>
            <p className="hud-control-note">保存与完整详情，只在停稳后手机进行；附近线索不是自动邀请。</p>
          </div>
        </div>

        <div className="hud-boundary-note">
          <Eye size={15} aria-hidden="true" />
          <p>无授权也可看看现实。仅本人公开的短时状态、且当前驾驶者为本人时，才展示自己的状态；不自动保存路过轨迹。</p>
        </div>
        <details className="hud-reference">
          <summary>构图参考与概念边界</summary>
          <p>借鉴 BMW i Vision Dee 的宽幅、低位信息构图，保留上部现实。这里是「专注 / 附近 / 驻车增强」三个自定义密度档，不是 BMW 原版五级。BMW 五级依次为：非数字体验、第2级驾驶相关信息、第3级通信系统内容、第4级增强现实投影、第5级虚拟世界。</p>
          <p>背景是概念环境，不是实时摄像或定位；样本车卡不与画面车辆精准对应。没有车辆硬件接入、现实配准或人因安全验证，不宣称 L3 安全开放。原生警告始终优先于概念展示层。</p>
        </details>
      </div>
    </section>
  );
}
