import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  Fan,
  HandHeart,
  LockKeyhole,
  MapPin,
  Navigation,
  ParkingCircle,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Waves,
} from "lucide-react";
import {
  activities,
  allActivities,
  locked,
  memberCount,
  currentRegistration,
  canJoin,
  preparation,
  type Activity,
  type DemoProps,
  type Mode,
} from "./model";
import { Mark, TopicIcon } from "./Visuals";
import { CarArtwork } from "./CardStudio";
import { canSee } from "./cards";
import CockpitCenter from "./CockpitCenter";
import CockpitJourney from "./CockpitJourney";
import CockpitHelp from "./CockpitHelp";
import "./cockpit.css";

type CockpitSection =
  | "car"
  | "journey"
  | "nearby"
  | "intent"
  | "mine"
  | "tools"
  | "help";
const sections = [
  { id: "car", label: "我的爱车", icon: Radio },
  { id: "journey", label: "我的行程", icon: Navigation },
  { id: "nearby", label: "附近活动", icon: Compass },
  { id: "intent", label: "本次意图", icon: Sparkles },
  { id: "mine", label: "报名准备", icon: Ticket },
  { id: "tools", label: "车卡工具", icon: Radio },
  { id: "help", label: "寻求帮助", icon: HandHeart },
] as const;
const primarySections = [
  { id: "car", label: "我的爱车", icon: Radio },
  { id: "journey", label: "一起出去玩", icon: Compass },
  { id: "help", label: "寻求帮助", icon: HandHeart },
] as const;

export function cockpitPrimarySection(section: CockpitSection) {
  if (section === "help") return "help";
  return section === "car" || section === "tools" ? "car" : "journey";
}

export function createCockpitReply(activityId: string, text: string) {
  return { activityId, author: "我 · 预设回复", text };
}

export default function Cockpit({
  state,
  dispatch,
  notify,
  setPhonePage,
}: DemoProps) {
  const [section, setSection] = useState<CockpitSection>("car");
  const [detail, setDetail] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [journeyTarget, setJourneyTarget] = useState<string | null>(null);
  const [preparationReturn, setPreparationReturn] =
    useState<CockpitSection | null>(null);
  const [reply, setReply] = useState("");
  const isLocked = locked(state, "cockpit");
  const primary = cockpitPrimarySection(section);
  const catalog = allActivities(state);
  const selected =
    catalog.find(activity => activity.id === state.selected) ?? activities[0];
  const pendingActivity =
    state.handoff?.to === "cockpit" && state.handoff.page === "detail"
      ? catalog.find(activity => activity.id === state.handoff?.activityId)
      : undefined;
  const registrations = catalog.filter(activity =>
    state.registrations.includes(activity.id)
  );
  const mine = currentRegistration(state);

  useEffect(() => {
    if (isLocked) {
      setDetail(false);
      setAgreed(false);
      setJourneyTarget(null);
      setReply("");
    }
  }, [isLocked]);

  useEffect(() => {
    setAgreed(false);
    setReply("");
    if (catalog.find(activity => activity.id === state.selected)?.complex)
      setDetail(false);
  }, [state.selected]);

  function openActivity(activity: Activity) {
    if (isLocked) return;
    if (cockpitPrimarySection(section) !== "journey") setSection("nearby");
    dispatch({ type: "patch", data: { selected: activity.id } });
    setAgreed(false);
    if (activity.complex) {
      setDetail(false);
      dispatch({
        type: "patch",
        data: {
          handoff: {
            to: "phone",
            page: "detail",
            activityId: activity.id,
            label: activity.title,
          },
        },
      });
      setPhonePage("detail");
      notify("已将活动详情接续到手机，请在手机确认参与条件。");
      return;
    }
    setDetail(true);
  }

  function handoff(
    page: "cards" | "tools" | "help" | "together" | "create",
    label: string
  ) {
    if (isLocked) return;
    dispatch({
      type: "patch",
      data: { handoff: { to: "phone", page, label } },
    });
    setPhonePage(page);
    notify("已接续到手机，仅为本地演示。");
  }

  function join() {
    if (isLocked || !agreed || selected.complex || !canJoin(state, selected.id))
      return;
    dispatch({ type: "join", id: selected.id });
    notify("演示报名已确认，没有发送真实通知。");
    setSection("mine");
    setDetail(false);
    setAgreed(false);
  }

  function renderNavigationSummary({ activity }: { activity: Activity }) {
    const currentNavigation =
      state.selected === activity.id ? state.navigation : "idle";
    return (
      <div className="cockpit-navigation-summary">
        <div className="cockpit-navigation-label">
          <Navigation size={17} />
          <span>公共集合点 · 模拟导航</span>
        </div>
        <strong>{activity.place}</strong>
        {currentNavigation === "idle" && (
          <button
            className="cockpit-button cockpit-button-blue"
            onClick={() => {
              if (isLocked) return;
              dispatch({
                type: "patch",
                data: { selected: activity.id, navigation: "submitted" },
              });
              notify("仅模拟提交公共目的地，尚未接受，未启动导航。");
            }}
          >
            模拟提交目的地
            <ArrowRight size={17} />
          </button>
        )}
        {currentNavigation === "submitted" && (
          <>
            <span className="cockpit-status-text">已提交 · 等待模拟回执</span>
            <button
              className="cockpit-button cockpit-button-blue"
              onClick={() => {
                if (isLocked) return;
                dispatch({
                  type: "patch",
                  data: { selected: activity.id, navigation: "accepted" },
                });
                notify("你已模拟接受回执，没有启动实际导航。");
              }}
            >
              模拟接受回执
              <Check size={17} />
            </button>
          </>
        )}
        {currentNavigation === "accepted" && (
          <div className="cockpit-receipt">
            <CheckCircle2 size={18} />
            <span>
              模拟回执已接受
              <br />
              <small>未启动实际路线</small>
            </span>
          </div>
        )}
        {state.selected !== activity.id && state.navigation !== "idle" && (
          <p className="cockpit-caption">
            共享演示：其他提交
            {state.navigation === "submitted" ? "正在等待回执" : "已接受回执"}
            ，不代表此集合点已提交。
          </p>
        )}
        <p className="cockpit-caption">仅公共目的地，不含个人位置。</p>
      </div>
    );
  }

  function renderActivityTicket({ activity }: { activity: Activity }) {
    return (
      <button
        key={activity.id}
        className="cockpit-ticket"
        onClick={() => openActivity(activity)}
        aria-label={`${activity.title}，${activity.complex ? "接续手机详情" : "查看详情"}`}
      >
        <div className="cockpit-ticket-photo">
          {activity.image ? (
            <img src={activity.image} alt="" />
          ) : (
            <div className="cockpit-topic-art" aria-hidden="true">
              <TopicIcon name={activity.icon} size={36} />
            </div>
          )}
          <span className="cockpit-ticket-category">
            <TopicIcon name={activity.icon} size={14} />
            {activity.topic}
          </span>
        </div>
        <div className="cockpit-ticket-info">
          <span className="cockpit-ticket-eyebrow">
            {activity.subtitle}
            {state.registrations.includes(activity.id) ? " · 已报名" : ""}
          </span>
          <h3>{activity.title}</h3>
          <div className="cockpit-ticket-meta">
            <span>
              <Clock3 size={14} />
              {activity.time}
            </span>
            <span>
              {memberCount(state, activity)}/{activity.capacity} 人
            </span>
            <span>{activity.duration}</span>
          </div>
          <p className="cockpit-ticket-place">
            <MapPin size={13} />
            {activity.place}
          </p>
        </div>
        <span className="cockpit-ticket-action">
          {activity.complex ? (
            <Smartphone size={21} />
          ) : (
            <ArrowRight size={23} />
          )}
          <small>{activity.complex ? "手机详情" : "看详情"}</small>
        </span>
      </button>
    );
  }

  function renderCar() {
    return (
      <CockpitCenter
        state={state}
        dispatch={dispatch}
        notify={notify}
        setPhonePage={setPhonePage}
      />
    );
  }

  function renderJourney(view: "journey" | "nearby") {
    return (
      <CockpitJourney
        state={state}
        dispatch={dispatch}
        notify={notify}
        view={view}
        targetId={journeyTarget}
        onSelectTarget={activity => {
          if (isLocked) return;
          dispatch({ type: "patch", data: { selected: activity.id } });
          setJourneyTarget(activity.id);
        }}
        onShowNearby={() => {
          if (!isLocked) setSection("nearby");
        }}
        onPreparation={activity => {
          if (isLocked || !state.registrations.includes(activity.id)) return;
          dispatch({ type: "patch", data: { selected: activity.id } });
          setPreparationReturn(section);
          setSection("mine");
          setDetail(false);
        }}
        onPhoneActivities={page =>
          handoff(page, page === "create" ? "我要组局" : "附近活动与报名")
        }
        renderActivityTicket={renderActivityTicket}
        renderNavigationSummary={renderNavigationSummary}
      />
    );
  }

  function renderIntent() {
    const modes: Mode[] = ["看看就好", "安静参加", "愿意聊聊"];
    return (
      <div className="cockpit-intent-page">
        <div className="cockpit-page-heading">
          <span className="cockpit-eyebrow">YOUR OWN PACE</span>
          <h1>这一会儿，想怎么过？</h1>
          <p>选择只更新本次意图，不会自动公开位置或邀请他人。</p>
        </div>
        <div className="cockpit-intent-fields">
          <div className="cockpit-field">
            <h2>我想留出</h2>
            <div className="cockpit-options">
              {["30 分钟", "45 分钟", "60 分钟"].map(duration => (
                <button
                  key={duration}
                  className={`cockpit-choice ${state.duration === duration ? "cockpit-choice-active" : ""}`}
                  aria-pressed={state.duration === duration}
                  onClick={() =>
                    dispatch({ type: "patch", data: { duration } })
                  }
                >
                  <Clock3 size={17} />
                  {duration}
                </button>
              ))}
            </div>
          </div>
          <div className="cockpit-field">
            <h2>此刻感兴趣</h2>
            <div className="cockpit-options cockpit-topics">
              {catalog.map(activity => (
                <button
                  key={activity.id}
                  className={`cockpit-choice ${state.intentTopic === activity.topic ? "cockpit-choice-active" : ""}`}
                  aria-pressed={state.intentTopic === activity.topic}
                  onClick={() =>
                    dispatch({
                      type: "patch",
                      data: { intentTopic: activity.topic },
                    })
                  }
                >
                  <TopicIcon name={activity.icon} />
                  {activity.topic}
                </button>
              ))}
            </div>
          </div>
          <div className="cockpit-field">
            <h2>我的参与节奏</h2>
            <div className="cockpit-options">
              {modes.map(mode => (
                <button
                  key={mode}
                  className={`cockpit-choice ${state.mode === mode ? "cockpit-choice-active" : ""}`}
                  aria-pressed={state.mode === mode}
                  onClick={() => dispatch({ type: "patch", data: { mode } })}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="cockpit-intent-bottom">
          <p>
            <ShieldCheck size={17} />
            可以安静参加，也可以随时改变想法。
          </p>
          <button
            className="cockpit-button cockpit-button-yellow"
            onClick={() => {
              const chosen = catalog.find(
                activity => activity.topic === state.intentTopic
              );
              if (chosen) {
                openActivity(chosen);
              } else {
                setPhonePage("together");
                notify("已接续到手机浏览附近活动。");
              }
            }}
          >
            查看这类活动
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  function renderDetail() {
    const registered = state.registrations.includes(selected.id);
    return (
      <div className="cockpit-detail-page">
        <button
          className="cockpit-back"
          onClick={() => {
            setDetail(false);
            setAgreed(false);
          }}
        >
          <ArrowLeft size={17} />
          返回{sections.find(item => item.id === section)?.label}
        </button>
        <div className="cockpit-detail-grid">
          <div className="cockpit-detail-primary">
            <div
              className={`cockpit-detail-cover ${selected.image ? "" : "cockpit-topic-art"}`}
            >
              {selected.image ? (
                <img
                  src={selected.image}
                  alt={`${selected.topic}活动场景示意`}
                />
              ) : (
                <TopicIcon name={selected.icon} size={46} />
              )}
              <span>
                <TopicIcon name={selected.icon} size={16} />
                {selected.subtitle}
              </span>
            </div>
            <h1>{selected.title}</h1>
            <div className="cockpit-detail-meta">
              <span>
                <Clock3 size={16} />
                {selected.time} · {selected.duration}
              </span>
              <span>
                {memberCount(state, selected)}/{selected.capacity} 人
              </span>
            </div>
            <button
              className="cockpit-text-button"
              aria-pressed={state.plannedStops.includes(selected.id)}
              onClick={() => {
                if (isLocked) return;
                dispatch({ type: "plan-stop", id: selected.id });
                notify(
                  state.plannedStops.includes(selected.id)
                    ? "已移出私人行程草稿，报名未改变。"
                    : "已加入私人行程草稿，不等于报名或实际导航。"
                );
              }}
            >
              {state.plannedStops.includes(selected.id)
                ? "移出行程草稿"
                : "加入行程草稿 · 不等于报名"}
            </button>
            <div className="cockpit-condition">
              <ShieldCheck size={18} />
              <div>
                <strong>参与条件</strong>
                <p>{selected.condition}</p>
              </div>
            </div>
            {!registered ? (
              <>
                <label className="cockpit-consent">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={event => setAgreed(event.target.checked)}
                  />
                  <span>我已读并同意以上参与条件</span>
                </label>
                <button
                  className="cockpit-button cockpit-button-yellow cockpit-join"
                  disabled={!agreed}
                  onClick={join}
                >
                  确认报名 · 本地演示
                  <ArrowRight size={18} />
                </button>
              </>
            ) : (
              <div className="cockpit-registered-row">
                <span>
                  <CheckCircle2 size={19} />
                  你已报名
                </span>
                <button
                  className="cockpit-button cockpit-button-yellow"
                  onClick={() => {
                    setPreparationReturn(
                      section === "mine" ? preparationReturn : section
                    );
                    setSection("mine");
                    setDetail(false);
                  }}
                >
                  查看本人准备
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </div>
          {renderNavigationSummary({ activity: selected })}
        </div>
      </div>
    );
  }

  function renderMine() {
    if (!mine)
      return (
        <div className="cockpit-empty">
          {preparationReturn && (
            <button
              className="cockpit-back"
              onClick={() => {
                setSection(preparationReturn);
                setPreparationReturn(null);
              }}
            >
              <ArrowLeft size={17} />
              返回{sections.find(item => item.id === preparationReturn)?.label}
            </button>
          )}
          <span className="cockpit-empty-icon">
            <Ticket size={42} />
          </span>
          <span className="cockpit-eyebrow">A PLAN, AT YOUR PACE</span>
          <h1>还没有报名的活动</h1>
          <p>先看看附近。遇到感兴趣的，再决定加入。</p>
          <button
            className="cockpit-button cockpit-button-yellow"
            onClick={() => setSection("nearby")}
          >
            去附近看看
            <ArrowRight size={18} />
          </button>
        </div>
      );
    const ended = state.ended.includes(mine.id);
    return (
      <div className="cockpit-mine-page">
        {preparationReturn && (
          <button
            className="cockpit-back"
            onClick={() => {
              setSection(preparationReturn);
              setPreparationReturn(null);
            }}
          >
            <ArrowLeft size={17} />
            返回{sections.find(item => item.id === preparationReturn)?.label}
          </button>
        )}
        <div className="cockpit-page-heading cockpit-heading-compact">
          <span className="cockpit-eyebrow">READY WHEN YOU ARE</span>
          <h1>
            我的活动{" "}
            <span>{registrations.length.toString().padStart(2, "0")}</span>
          </h1>
        </div>
        <div className="cockpit-registration-tabs" aria-label="选择已报名活动">
          {registrations.map(activity => (
            <button
              key={activity.id}
              className={`cockpit-registration-tab ${activity.id === mine.id ? "cockpit-registration-active" : ""}`}
              aria-pressed={activity.id === mine.id}
              onClick={() =>
                dispatch({ type: "patch", data: { selected: activity.id } })
              }
            >
              <TopicIcon name={activity.icon} size={16} />
              {activity.topic}
              <span>
                {state.ended.includes(activity.id) ? "已结束" : "已报名"}
              </span>
            </button>
          ))}
        </div>
        <div className="cockpit-mine-grid">
          <div className="cockpit-mine-main">
            <h2>{mine.title}</h2>
            <p className="cockpit-mine-time">
              <Clock3 size={16} />
              {mine.time} · {mine.duration}
            </p>
            <div className="cockpit-preparation">
              <span className="cockpit-eyebrow">
                {ended ? "活动已结束" : "本人准备 · 点一下确认"}
              </span>
              {preparation.map(item => {
                const checked = state.prepared.includes(
                  `${mine.id}:${item.key}`
                );
                return (
                  <button
                    key={item.key}
                    className={`cockpit-prep-item ${checked ? "cockpit-prep-checked" : ""}`}
                    aria-pressed={checked}
                    disabled={ended}
                    onClick={() =>
                      dispatch({
                        type: "prepare",
                        key: `${mine.id}:${item.key}`,
                      })
                    }
                  >
                    <span className="cockpit-prep-check">
                      {checked && <Check size={15} />}
                    </span>
                    {item.label}
                    <small>{checked ? "已准备" : "待准备"}</small>
                  </button>
                );
              })}
            </div>
            <div className="cockpit-transaction">
              <span>必要事务摘要</span>
              <p>按公共集合点到场；参与条件以手机详情为准。</p>
              <div className="cockpit-preset-replies">
                {["收到集合信息", "我会自带饮水"].map(text => (
                  <button
                    key={text}
                    disabled={ended}
                    aria-pressed={reply === text}
                    onClick={() => {
                      if (isLocked) return;
                      setReply(text);
                      dispatch({
                        type: "patch",
                        data: {
                          messages: [
                            ...state.messages,
                            createCockpitReply(mine.id, text),
                          ],
                        },
                      });
                      notify("预设回复仅记录在演示中，未发送真实消息。");
                    }}
                  >
                    {reply === text && <Check size={14} />}
                    {text}
                  </button>
                ))}
              </div>
              {reply && (
                <small className="cockpit-local-reply" role="status">
                  已记录：{reply} · 未真实发送
                </small>
              )}
            </div>
            <div className="cockpit-mine-actions">
              <button
                className="cockpit-text-button"
                onClick={() => openActivity(mine)}
              >
                {mine.complex ? "手机查看条件" : "查看参与条件"}
                <ChevronRight size={15} />
              </button>
              <button
                className="cockpit-text-button cockpit-muted-button"
                onClick={() => {
                  dispatch({ type: "leave", id: mine.id });
                  notify("已取消本地演示报名。");
                }}
              >
                取消报名
              </button>
            </div>
          </div>
          {renderNavigationSummary({ activity: mine })}
        </div>
      </div>
    );
  }

  function renderTools() {
    const carAuthorized = canSee(
      state.carVisibility,
      "members",
      state.registrations.includes(state.selected)
    );
    const qrLabel = {
      idle: "暂无挪车事务",
      accepted: "系统已受理演示事务",
      acknowledged: "本人已确认收到",
      handled: "本人已声明处理",
      closed: "演示事务已关闭",
    }[state.qr];
    return (
      <div className="cockpit-tools-page">
        <div className="cockpit-page-heading cockpit-heading-compact">
          <span className="cockpit-eyebrow">ONLY WHAT YOU ALLOW</span>
          <h1>车卡与事务工具</h1>
          <p>只展示你的授权范围，不展示其他人的车卡。</p>
        </div>
        <div className="cockpit-tools-grid">
          <div className="cockpit-car-card">
            <div className="cockpit-card-heading">
              <h2>我的简版车卡</h2>
              <span>{carAuthorized ? state.carVisibility : "私人"}</span>
            </div>
            {carAuthorized ? (
              <>
                <div className="cockpit-car-preview">
                  <CarArtwork skin={state.skin} compact />
                </div>
                <h3>{state.carAlias}</h3>
                <p>{state.skin} · 自述，非车辆认证</p>
                <div className="cockpit-car-topics">
                  {state.carFeatures.slice(0, 3).map(feature => (
                    <span key={feature}>{feature}</span>
                  ))}
                </div>
                <p>
                  {state.carConversationHooks[0] ||
                    "主题与出行经验，可以慢慢聊。"}
                </p>
              </>
            ) : (
              <div className="cockpit-car-private">
                <LockKeyhole size={37} />
                <h3>这张车卡，先留给自己。</h3>
                <p>
                  当前范围为「仅自己」
                  <br />
                  中控不显示车卡内容。
                </p>
              </div>
            )}
            <button
              className="cockpit-button cockpit-button-outline"
              onClick={() => handoff("cards", "车卡授权")}
            >
              在手机管理授权
              <Smartphone size={17} />
            </button>
          </div>
          <div className="cockpit-qr-card">
            <div className="cockpit-card-heading">
              <h2>挪车事务</h2>
              <span>本地演示</span>
            </div>
            <div className="cockpit-qr-symbol">
              <Radio size={30} />
            </div>
            <h3>{qrLabel}</h3>
            <p>
              只呈现事务状态，不公开号码。
              <br />
              没有真实二维码或消息通知。
            </p>
            {state.qr !== "idle" && (
              <div className="cockpit-qr-steps">
                <span className="cockpit-qr-step-done">1 受理</span>
                <ChevronRight size={12} />
                <span
                  className={
                    ["acknowledged", "handled", "closed"].includes(state.qr)
                      ? "cockpit-qr-step-done"
                      : ""
                  }
                >
                  2 本人确认
                </span>
                <ChevronRight size={12} />
                <span
                  className={
                    ["handled", "closed"].includes(state.qr)
                      ? "cockpit-qr-step-done"
                      : ""
                  }
                >
                  3 声明处理
                </span>
              </div>
            )}
            {state.qr === "accepted" && (
              <button
                className="cockpit-button cockpit-button-yellow"
                onClick={() =>
                  dispatch({ type: "patch", data: { qr: "acknowledged" } })
                }
              >
                本人确认收到
                <Check size={17} />
              </button>
            )}
            {state.qr === "acknowledged" && (
              <button
                className="cockpit-button cockpit-button-yellow"
                onClick={() =>
                  dispatch({ type: "patch", data: { qr: "handled" } })
                }
              >
                声明已处理
                <CheckCircle2 size={17} />
              </button>
            )}
            {state.qr === "idle" && (
              <button
                className="cockpit-button cockpit-button-outline"
                onClick={() => handoff("tools", "挪车事务")}
              >
                手机查看演练入口
                <Smartphone size={17} />
              </button>
            )}
            {["handled", "closed"].includes(state.qr) && (
              <span className="cockpit-status-text">
                演示已完成，不代表真实车辆已移动。
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderHelp() {
    return (
      <CockpitHelp
        state={state}
        dispatch={dispatch}
        notify={notify}
        setPhonePage={setPhonePage}
      />
    );
  }

  return (
    <section
      className={`cockpit ${isLocked ? "cockpit-locked" : ""}`}
      aria-label="在场中控 · 本地模拟环境"
    >
      <header className="cockpit-header">
        <Mark small />
        <div className="cockpit-header-status">
          <span className="cockpit-demo-pill">模拟环境</span>
          <span className="cockpit-vehicle-status">
            <ParkingCircle size={16} />
            {state.vehicle === "parked"
              ? "驻车模拟"
              : state.vehicle === "driving"
                ? "驾驶模拟"
                : state.vehicle === "takeover"
                  ? "接管模拟"
                  : "状态未知"}
          </span>
          <time className="cockpit-time" aria-label="演示时间十五点四十二分">
            15:42
          </time>
        </div>
      </header>
      {isLocked ? (
        <div className="cockpit-lock-screen">
          <span className="cockpit-lock-orbit">
            <ShieldCheck size={42} />
          </span>
          <span className="cockpit-eyebrow">PAUSE, FOR THE ROAD</span>
          <h1>
            {state.vehicle === "parked"
              ? "已驻车，等你继续。"
              : "先专注于路上。"}
          </h1>
          <p>
            {state.vehicle === "parked"
              ? "状态与请求页面仍收起，主动继续后再显示。"
              : "在场已收起人物与活动信息，驻车后可手动接续。"}
          </p>
          {state.vehicle === "parked" ? (
            <button
              className="cockpit-button cockpit-button-yellow"
              onClick={() => dispatch({ type: "resume" })}
            >
              继续驻车体验
              <ArrowRight size={18} />
            </button>
          ) : (
            <span className="cockpit-lock-wait">
              <LockKeyhole size={16} />
              等待驻车确认
            </span>
          )}
        </div>
      ) : (
        <div className="cockpit-body">
          <nav className="cockpit-nav" aria-label="中控页面">
            {primarySections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`cockpit-nav-item cockpit-nav-primary ${primary === id ? "cockpit-nav-active" : ""}`}
                aria-current={primary === id ? "page" : undefined}
                onClick={() => {
                  if (isLocked) return;
                  setSection(id);
                  setPreparationReturn(null);
                  setDetail(false);
                  setAgreed(false);
                }}
              >
                <Icon size={22} strokeWidth={1.7} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <main className="cockpit-main">
            <p className="cockpit-role-note">
              中控驻车装扮爱车、安排此行、提交求助；手机完成离车联系与完整组局，HUD简短展示自愿车贴。全部为本地演练。
            </p>
            {primary !== "help" && (
              <nav
                className="cockpit-subnav"
                aria-label={
                  primary === "car" ? "爱车次级内容" : "一起出去玩次级内容"
                }
              >
                {sections
                  .filter(item =>
                    primary === "car"
                      ? ["car", "tools"].includes(item.id)
                      : ["journey", "nearby", "mine", "intent"].includes(
                          item.id
                        )
                  )
                  .map(({ id, label }) => (
                    <button
                      key={id}
                      aria-current={
                        section === id && !detail ? "page" : undefined
                      }
                      onClick={() => {
                        if (isLocked) return;
                        if (id === "mine" && mine)
                          dispatch({
                            type: "patch",
                            data: { selected: mine.id },
                          });
                        setSection(id);
                        setDetail(false);
                        setAgreed(false);
                        setPreparationReturn(null);
                      }}
                    >
                      {id === "car" ? "本车装扮" : label}
                    </button>
                  ))}
              </nav>
            )}
            {pendingActivity && (
              <aside
                className="cockpit-handoff"
                aria-label="手机发来的活动待办"
              >
                <div>
                  <span>手机活动待办 · 本地接续</span>
                  <h3>{pendingActivity.title}</h3>
                  <p>
                    仅保存公共活动，不会新增报名、自动提交目的地或启动导航。
                  </p>
                </div>
                <div className="cockpit-handoff-actions">
                  <button
                    className="cockpit-button cockpit-button-blue"
                    onClick={() => {
                      if (isLocked) return;
                      dispatch({ type: "patch", data: { handoff: null } });
                      setSection("nearby");
                      openActivity(pendingActivity);
                    }}
                  >
                    打开活动待办 <ArrowRight size={16} />
                  </button>
                  <button
                    className="cockpit-button cockpit-button-outline"
                    onClick={() => {
                      if (isLocked) return;
                      dispatch({ type: "patch", data: { handoff: null } });
                      notify("已移除中控活动待办，没有取消或新增报名。");
                    }}
                  >
                    移除待办
                  </button>
                </div>
              </aside>
            )}
            {detail && !selected.complex
              ? renderDetail()
              : section === "car"
                ? renderCar()
                : section === "journey" || section === "nearby"
                  ? renderJourney(section)
                  : section === "intent"
                    ? renderIntent()
                    : section === "mine"
                      ? renderMine()
                      : section === "tools"
                        ? renderTools()
                        : renderHelp()}
          </main>
        </div>
      )}
      <footer className="cockpit-climate" aria-label="静态氛围装饰，非车辆控制">
        <div>
          <span className="cockpit-climate-number">
            22<span>°</span>
          </span>
          <span className="cockpit-climate-line" />
          <Fan size={17} />
          <span className="cockpit-climate-dashes">▰ ▰ ▱ ▱</span>
        </div>
        <p>静态氛围装饰 · 非车辆控制</p>
        <div>
          <Waves size={19} />
          <span className="cockpit-climate-number">
            22<span>°</span>
          </span>
        </div>
      </footer>
    </section>
  );
}
