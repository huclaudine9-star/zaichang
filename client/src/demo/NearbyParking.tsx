import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Car,
  Check,
  ChevronDown,
  Clock3,
  HeartPulse,
  List,
  LockKeyhole,
  Map,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Send,
  TriangleAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { canSee, type Audience, type CardKind } from "./cards";
import { CarArtwork } from "./CardStudio";
import CarActions from "./CarActions";
import {
  activities,
  locked,
  memberCount,
  type Activity,
  type DemoProps,
  type DemoState,
} from "./model";
import {
  getSpot,
  parkingCards,
  requestAllowed,
  requestStatus,
  type ParkingSpot,
} from "./nearby";
import "./parking.css";

export type NearbyParkingProps = DemoProps & {
  onView: (id: string, kind: CardKind, audience: Audience) => void;
  onActivity: (activity: Activity) => void;
};
type ResourceProps = Pick<DemoProps, "state" | "dispatch" | "notify">;
const filters = ["全部", "外观作品", "兴趣相关", "可用资源"] as const;
type Filter = (typeof filters)[number];
const places = ["湖畔公园", "城市驿站"];

// Relevance is solely from the car's public self-description, never private person fields.
function carRelated(state: DemoState, spot: ParkingSpot) {
  const ownText = [...state.carFeatures, ...state.carConversationHooks].join(
    " "
  );
  const otherText = [...spot.card.features, ...spot.card.carHooks].join(" ");
  const tokens = [
    "收纳",
    "整理",
    "露营",
    "出行",
    "装备",
    "贴纸",
    "角色",
    "音乐",
    "短途",
    "用品",
    "野餐",
    "长装备",
    "蓝色",
  ];
  return tokens.some(
    token => ownText.includes(token) && otherText.includes(token)
  );
}
function allowedSpot(spot: ParkingSpot) {
  const cardScope = spot.card.carVisibility;
  return canSee(cardScope, spot.card.id === "self" ? "self" : "nearby", false);
}
function ResourceLabel({
  spot,
  state,
}: {
  spot: ParkingSpot;
  state: DemoState;
}) {
  if (!spot.resourceOpen) return <span>资源未开放</span>;
  const request = [...state.nearRequests]
    .reverse()
    .find(
      item =>
        item.target === spot.card.id &&
        item.sender === "self" &&
        item.kind === "resource"
    );
  if (request?.status === "ready")
    return <span>持有人本次确认可取 · 演练</span>;
  if (request?.status === "delivering")
    return <span>持有人本次确认运送 · 尚未到达</span>;
  return (
    <span>
      {spot.resourceState}
      {["已确认可取", "已确认运送"].includes(spot.resourceState)
        ? " · 持有人自述"
        : " · 可取待确认"}
    </span>
  );
}

export default function NearbyParking({
  state,
  dispatch,
  notify,
  onView,
  onActivity,
}: NearbyParkingProps) {
  const [view, setView] = useState<"map" | "list">("map");
  const [filter, setFilter] = useState<Filter>("全部");
  const [aedOpen, setAEDOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const previousPlace = useRef(state.place);
  const placeChanged = previousPlace.current !== state.place;
  const quickRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const modalTitle = useId();
  const spots = parkingCards(
    placeChanged ? { ...state, myCarConfirmed: false } : state
  ).filter(allowedSpot);
  const shown = spots.filter(
    spot =>
      filter === "全部" ||
      (filter === "外观作品" && Boolean(spot.card.skin)) ||
      (filter === "兴趣相关" && carRelated(state, spot)) ||
      (filter === "可用资源" && spot.resourceOpen)
  );
  const selected = placeChanged
    ? shown[0]
    : (shown.find(spot => spot.card.id === state.selectedNearby) ?? shown[0]);
  const selectedId = selected?.card.id ?? "";
  useEffect(() => {
    if (placeChanged) return;
    if (state.selectedNearby !== selectedId)
      dispatch({ type: "patch", data: { selectedNearby: selectedId } });
  }, [selectedId, state.selectedNearby, dispatch, placeChanged]);
  useEffect(() => {
    if (previousPlace.current === state.place) return;
    previousPlace.current = state.place;
    setFilter("全部");
    dispatch({
      type: "patch",
      data: {
        myCarConfirmed: false,
        selectedNearby:
          parkingCards({ ...state, myCarConfirmed: false }).filter(
            allowedSpot
          )[0]?.card.id ?? "",
      },
    });
  }, [state.place, dispatch, state]);
  useEffect(() => {
    setConfirmOpen(false);
  }, [state.place]);
  useEffect(() => {
    if (!aedOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setAEDOpen(false);
      }
      if (event.key !== "Tab") return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]'
      );
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === modalRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === modalRef.current)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      (previousFocus ?? quickRef.current)?.focus();
    };
  }, [aedOpen]);

  const changePlace = (place: string) => {
    if (place === state.place) return;
    setFilter("全部");
    // A local confirmation is place-specific, not proof of arrival at the next place.
    const next = { ...state, place, myCarConfirmed: false };
    dispatch({
      type: "patch",
      data: {
        place,
        myCarConfirmed: false,
        selectedNearby:
          parkingCards(next).filter(allowedSpot)[0]?.card.id ?? "",
      },
    });
  };
  const selectedSpot = selected && getSpot(state, selected.card.id);
  const validSelected =
    selectedSpot && allowedSpot(selectedSpot) ? selectedSpot : undefined;
  const own = validSelected?.card.id === "self";
  const profileVisible = Boolean(
    validSelected &&
      (own || canSee(validSelected.card.profileVisibility, "nearby", false))
  );
  const nearbyActivities = activities.filter(activity =>
    activity.place.startsWith(state.place)
  );

  return (
    <section className="nbr nbr-parking" aria-label="附近停车场与授权车卡">
      <header className="nbr-header">
        <div>
          <span className="nbr-eyebrow">BACK TO NEARBY</span>
          <h2>回到附近</h2>
          <p>先遇见一间移动小客厅。</p>
        </div>
        <span className="nbr-header-mark">
          <Car size={24} aria-hidden="true" />
        </span>
      </header>
      <button
        ref={quickRef}
        type="button"
        className="nbr-aed-quick"
        onClick={() => setAEDOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={aedOpen}
      >
        <span className="nbr-quick-icon">
          <HeartPulse size={22} aria-hidden="true" />
        </span>
        <span>
          <b>AED 快速查询</b>
          <small>独立资源入口 · 演练，不用于急救</small>
        </span>
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <div className="nbr-toolbar">
        <label className="nbr-place">
          <MapPin size={16} aria-hidden="true" />
          <select
            value={state.place}
            aria-label="选择示例场所"
            onChange={event => changePlace(event.target.value)}
          >
            {places.map(place => (
              <option key={place} value={place}>
                {place} · 示例
              </option>
            ))}
          </select>
        </label>
        <div className="nbr-view-toggle" aria-label="停车场展示方式">
          <button
            type="button"
            className={view === "map" ? "nbr-chosen" : ""}
            aria-pressed={view === "map"}
            onClick={() => setView("map")}
          >
            <Map size={14} />
            图示
          </button>
          <button
            type="button"
            className={view === "list" ? "nbr-chosen" : ""}
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <List size={14} />
            列表
          </button>
        </div>
      </div>
      <div className="nbr-filter-row" aria-label="筛选授权车卡">
        {filters.map(value => (
          <button
            type="button"
            key={value}
            className={`nbr-chip ${filter === value ? "nbr-chosen" : ""}`}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <p className="nbr-filter-note">
        {filter === "兴趣相关"
          ? "按双方车卡自述特征 / 车卡话题匹配，不读取未公开人卡。"
          : filter === "可用资源"
            ? "列出开放查询的登记资源；登记不代表已确认可取。"
            : "仅展示授权合成示例与本人预览，不代表全部实际车辆或车主。"}
      </p>
      {view === "map" ? (
        <div
          className="nbr-map"
          aria-label={`${state.place}停车场区位示意，非真实地图`}
        >
          <svg
            className="nbr-map-structure"
            viewBox="0 0 400 300"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <rect width="400" height="300" fill="#edf1e8" />
            <path
              d="M0 145 H400 M190 0 V300"
              stroke="#fffdf7"
              strokeWidth="55"
            />
            <path
              d="M0 145 H400 M190 0 V300"
              stroke="#d7d9d1"
              strokeWidth="1"
              strokeDasharray="5 6"
            />
            <path d="M0 225 Q60 185 100 240 T180 270 V300 H0Z" fill="#d2e2ef" />
            <rect
              x="235"
              y="190"
              width="120"
              height="57"
              rx="12"
              fill="#dfdfcb"
            />
            <path
              d="M40 58 V100 M75 58 V100 M110 58 V100 M145 58 V100 M250 58 V100 M285 58 V100 M320 58 V100 M355 58 V100"
              stroke="#c2cbbb"
              strokeWidth="2"
            />
          </svg>
          <span className="nbr-map-label nbr-map-title">
            {state.place} / 区位图示
          </span>
          <span className="nbr-map-label nbr-map-public">公共通道</span>
          <span className="nbr-map-label nbr-map-zone">公共区域</span>
          {shown.map(spot => (
            <button
              type="button"
              key={spot.card.id}
              className={`nbr-map-pin ${selectedId === spot.card.id ? "nbr-map-selected" : ""} ${spot.card.id === "self" ? "nbr-map-own" : ""}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` } as CSSProperties}
              aria-label={`选择${spot.card.id === "self" ? "本人预览" : "示例车卡"}：${spot.card.carAlias}，${spot.locationPublic || spot.card.id === "self" ? spot.zone : "区位未公开"}`}
              aria-pressed={selectedId === spot.card.id}
              onClick={() =>
                dispatch({
                  type: "patch",
                  data: { selectedNearby: spot.card.id },
                })
              }
            >
              <Car size={18} aria-hidden="true" />
              <span>{spot.card.id === "self" ? "我 · 仅自己" : spot.slot}</span>
            </button>
          ))}
          <span className="nbr-map-foot">
            百分比布局示意 · 无定位 / 精确距离
          </span>
        </div>
      ) : (
        <div className="nbr-list" aria-label="授权车卡列表">
          {shown.map(spot => (
            <button
              type="button"
              key={spot.card.id}
              className={`nbr-list-card ${selectedId === spot.card.id ? "nbr-chosen" : ""}`}
              aria-pressed={selectedId === spot.card.id}
              onClick={() =>
                dispatch({
                  type: "patch",
                  data: { selectedNearby: spot.card.id },
                })
              }
            >
              <div className="nbr-list-art">
                <CarArtwork skin={spot.card.skin} compact />
              </div>
              <div className="nbr-list-info">
                <span className="nbr-stamp">
                  {spot.card.id === "self"
                    ? "本人预览 · 仅自己"
                    : "授权合成示例"}
                </span>
                <b>{spot.card.carAlias}</b>
                <p>{spot.card.vehicleForm}</p>
                <small>
                  {spot.locationPublic || spot.card.id === "self"
                    ? spot.zone
                    : "区位未公开"}
                </small>
              </div>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {!shown.length && (
        <div className="nbr-empty">
          <Car size={24} aria-hidden="true" />
          <b>这个筛选下暂无可展示的车卡</b>
          <p>可以查看全部，或切换另一个示例场所。</p>
          <button
            type="button"
            className="nbr-btn"
            onClick={() => setFilter("全部")}
          >
            查看全部
          </button>
        </div>
      )}
      <div className="nbr-map-legend">
        <span>
          <i className="nbr-legend-dot" />
          授权示例 {spots.filter(spot => spot.card.id !== "self").length} 张
        </span>
        <span>
          <i className="nbr-legend-dot nbr-legend-own" />
          本人确认后仅自己预览
        </span>
      </div>
      <section className="nbr-my-confirm" aria-label="本人车辆本地确认">
        <div className="nbr-section-heading">
          <div>
            <b>
              {state.myCarConfirmed
                ? "本人的车卡已加入预览"
                : "我的车，还没确认在这里"}
            </b>
            <p className="nbr-note">
              本地模拟确认，不是可信绑定或现场车辆认证。
            </p>
          </div>
          <button
            type="button"
            className="nbr-btn"
            onClick={() =>
              state.myCarConfirmed
                ? dispatch({
                    type: "patch",
                    data: {
                      myCarConfirmed: false,
                      selectedNearby:
                        spots.find(spot => spot.card.id !== "self")?.card.id ??
                        "",
                    },
                  })
                : setConfirmOpen(!confirmOpen)
            }
          >
            {state.myCarConfirmed ? "撤回预览" : "本人确认"}
          </button>
        </div>
        {confirmOpen && !state.myCarConfirmed && (
          <div className="nbr-form">
            <p className="nbr-small">
              将本人的车卡作为当前 {state.place}{" "}
              的模拟在场预览，仅自己可见；不更改任何对外公开开关。
            </p>
            <button
              type="button"
              className="nbr-btn nbr-btn-blue nbr-wide"
              onClick={() => {
                dispatch({
                  type: "patch",
                  data: { myCarConfirmed: true, selectedNearby: "self" },
                });
                setFilter("全部");
                setConfirmOpen(false);
              }}
            >
              <Check size={15} />
              我是本人，确认本场模拟预览
            </button>
            <button
              type="button"
              className="nbr-text-btn"
              onClick={() => setConfirmOpen(false)}
            >
              暂不确认
            </button>
          </div>
        )}
      </section>

      {validSelected && (
        <article className="nbr-selected-card" aria-label="选中的车卡摘要">
          <div className="nbr-card-top">
            <span className="nbr-eyebrow">A LITTLE ROOM HERE</span>
            <span className="nbr-stamp">
              {own ? "本人预览 · 仅自己" : "授权合成示例"}
            </span>
          </div>
          <h3>{validSelected.card.carAlias}</h3>
          <p className="nbr-car-form">{validSelected.card.vehicleForm}</p>
          <CarArtwork skin={validSelected.card.skin} />
          <div className="nbr-work-note">
            <Palette size={14} aria-hidden="true" />
            <span>{validSelected.card.skin} · 数字作品，非实体改装</span>
          </div>
          <div className="nbr-card-body">
            <span className="nbr-mini-label">车辆自述特征</span>
            <div className="nbr-chips">
              {validSelected.card.features.map(feature => (
                <span className="nbr-chip" key={feature}>
                  {feature}
                </span>
              ))}
            </div>
            {validSelected.card.carNote && (
              <p className="nbr-card-note">{validSelected.card.carNote}</p>
            )}
            <div className="nbr-car-hooks">
              <span className="nbr-mini-label">车卡想聊的事</span>
              <div className="nbr-chips">
                {validSelected.card.carHooks.map(hook => (
                  <span className="nbr-chip" key={hook}>
                    {hook}
                  </span>
                ))}
              </div>
            </div>
            <div className="nbr-facts">
              <div>
                <MessageCircle size={15} aria-hidden="true" />
                <span>此刻状态</span>
                <b>
                  {validSelected.presencePublic || own
                    ? validSelected.presence
                    : "未公开"}
                </b>
                {own && !validSelected.presencePublic && (
                  <small>仅自己看见</small>
                )}
              </div>
              <div>
                <MapPin size={15} aria-hidden="true" />
                <span>区位图示</span>
                <b>
                  {validSelected.locationPublic || own
                    ? `${validSelected.zone} · ${validSelected.slot}`
                    : "未公开"}
                </b>
                <small>
                  {own && !validSelected.locationPublic ? "仅自己 · " : ""}
                  示意，非精确车位定位
                </small>
              </div>
              <div>
                <Package size={15} aria-hidden="true" />
                <span>资源开放</span>
                <b>
                  <ResourceLabel spot={validSelected} state={state} />
                </b>
                <small>与此刻状态、聊天许可独立</small>
              </div>
            </div>
            <section
              className={`nbr-person-summary ${profileVisible ? "" : "nbr-person-locked"}`}
              aria-label="独立权限的人卡摘要"
            >
              {profileVisible ? (
                <>
                  <UserRound size={16} aria-hidden="true" />
                  <div>
                    <span className="nbr-mini-label">
                      {own ? "我的人卡 · 仅自己预览" : "已公开人卡摘要"}
                    </span>
                    <b>{validSelected.card.nickname}</b>
                    <p>{validSelected.card.bio}</p>
                  </div>
                </>
              ) : (
                <>
                  <LockKeyhole size={18} aria-hidden="true" />
                  <div>
                    <b>人卡未向附近公开</b>
                    <p>车卡公开不代表人卡公开，昵称、介绍与兴趣均遮挡。</p>
                  </div>
                </>
              )}
            </section>
            <div className="nbr-view-links">
              <button
                type="button"
                className="nbr-btn nbr-btn-blue"
                onClick={() =>
                  onView(validSelected.card.id, "car", own ? "self" : "nearby")
                }
              >
                <Car size={15} />
                完整车卡
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="nbr-btn"
                onClick={() =>
                  onView(
                    validSelected.card.id,
                    "person",
                    own ? "self" : "nearby"
                  )
                }
              >
                <UserRound size={15} />
                {profileVisible ? "看人卡" : "人卡权限页"}
              </button>
            </div>
            <CarActions
              key={validSelected.card.id}
              state={state}
              dispatch={dispatch}
              notify={notify}
              cardId={validSelected.card.id}
            />
          </div>
        </article>
      )}
      <details className="nbr-activities">
        <summary>
          <span>
            <Users size={17} aria-hidden="true" />
            <b>附近活动</b>
            <small>{nearbyActivities.length} 个示例 · 有兴趣再看看</small>
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="nbr-activity-list">
          {nearbyActivities.map(activity => (
            <button
              type="button"
              className="nbr-activity"
              key={activity.id}
              onClick={() => onActivity(activity)}
            >
              <img
                src={activity.image}
                alt="活动场景示意照片，非实际参加者"
                loading="lazy"
              />
              <div>
                <b>{activity.title}</b>
                <p>{activity.subtitle}</p>
                <small>
                  <Clock3 size={11} aria-hidden="true" />
                  {activity.time} · {memberCount(state, activity)}/
                  {activity.capacity} 人
                </small>
                {state.registrations.includes(activity.id) && (
                  <span className="nbr-stamp">本次已报名</span>
                )}
              </div>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      </details>
      <p className="nbr-footer-note">
        本次内存演示，无真实定位、通知或车辆控制；刷新 / 重置清除。
      </p>
      {aedOpen && (
        <div
          className="nbr-modal-backdrop"
          onClick={event => {
            if (event.target === event.currentTarget) setAEDOpen(false);
          }}
        >
          <div
            ref={modalRef}
            tabIndex={-1}
            className="nbr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={modalTitle}
          >
            <header className="nbr-modal-header">
              <h2 id={modalTitle}>AED 资源查询 · 演练</h2>
              <button
                type="button"
                className="nbr-icon-btn"
                aria-label="关闭AED资源查询"
                onClick={() => setAEDOpen(false)}
              >
                <X size={20} />
              </button>
            </header>
            <AEDPanel state={state} dispatch={dispatch} notify={notify} />
          </div>
        </div>
      )}
    </section>
  );
}

/** Can also be mounted directly on the phone help page; no social or credit gate. */
export function AEDPanel({ state, dispatch, notify }: ResourceProps) {
  const [topic, setTopic] = useState("");
  const [consent, setConsent] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const id = useId();
  const spot = getSpot(state, "snow-host");
  const visible = Boolean(
    spot && canSee(spot.card.carVisibility, "nearby", false)
  );
  const allowed = visible && requestAllowed(state, "snow-host", "resource");
  const disabled = locked(state, "phone");
  const request = [...state.nearRequests]
    .reverse()
    .find(
      item =>
        item.target === "snow-host" &&
        item.sender === "self" &&
        item.kind === "resource"
    );
  const active = Boolean(
    request && !["declined", "resolved"].includes(request.status)
  );
  return (
    <section className="nbr nbr-aed-panel" aria-label="AED资源演练查询">
      <div className="nbr-aed-warning" role="note">
        <TriangleAlert size={25} aria-hidden="true" />
        <div>
          <b>全部为演练，不用于真实急救</b>
          <p>
            真实急救立即呼叫 120，按调度指导行动，不要等待 App
            回应。这里不拨号、不调度、不承诺配送。
          </p>
        </div>
      </div>
      <p className="nbr-small nbr-aed-intro">
        资源查询无需积分、活动报名或建立社交关系。以下均非真实 AED
        网点，无精确距离。
      </p>
      <div className="nbr-section-heading">
        <h3>先看公共服务站示例</h3>
        <span className="nbr-stamp">未核验</span>
      </div>
      {[
        { title: "湖畔公园 · 公共服务站", place: "示例公共入口区域" },
        { title: "城市驿站 · 服务台", place: "示例公共露台区域" },
      ].map(station => (
        <article className="nbr-aed-station" key={station.title}>
          <div className="nbr-station-heading">
            <HeartPulse size={20} aria-hidden="true" />
            <div>
              <h4>{station.title}</h4>
              <span className="nbr-status">公共候选 · 未核验</span>
            </div>
          </div>
          <p className="nbr-small">{station.place} · 非导航地址</p>
          <dl className="nbr-aed-facts">
            <div>
              <dt>演练核对</dt>
              <dd>15:30（模拟时间）</dd>
            </div>
            <div>
              <dt>设备在位</dt>
              <dd>待现场核验</dd>
            </div>
            <div>
              <dt>维护情况</dt>
              <dd>待核验</dd>
            </div>
            <div>
              <dt>取用方式</dt>
              <dd>待确认</dd>
            </div>
          </dl>
          <p className="nbr-note">
            仅展示公共候选信息结构，不声称安全可用；现场询问工作人员并遵循调度指导。
          </p>
        </article>
      ))}
      {visible && spot && (
        <section className="nbr-aed-car" aria-label="已授权车载AED示例">
          <div className="nbr-section-heading">
            <h3>另一个候选：车载示例</h3>
            <span className="nbr-stamp">不是公共站</span>
          </div>
          <div className="nbr-station-heading">
            <Car size={21} aria-hidden="true" />
            <div>
              <h4>{spot.card.carAlias}（雪线号示例）</h4>
              <span className="nbr-status">
                {request?.status === "ready"
                  ? "持有人确认可取（演练）"
                  : request?.status === "delivering"
                    ? "持有人确认运送（演练）"
                    : request?.status === "resolved"
                      ? "请求者已核实取到（演练）"
                      : "已登记 · 未确认可取"}
              </span>
            </div>
          </div>
          <p className="nbr-small">
            城市驿站 · 公共露台侧区位示意。资源持有人独立于车主和当前驾驶者。
          </p>
          <dl className="nbr-aed-facts">
            <div>
              <dt>演练核对</dt>
              <dd>15:30（模拟时间）</dd>
            </div>
            <div>
              <dt>设备在位</dt>
              <dd>
                {request && ["ready", "delivering"].includes(request.status)
                  ? "持有人演练声明，非实物核验"
                  : "登记信息，仍待核验"}
              </dd>
            </div>
            <div>
              <dt>维护情况</dt>
              <dd>待核验</dd>
            </div>
            <div>
              <dt>取用方式</dt>
              <dd>
                {request?.status === "ready"
                  ? "持有人声明可取，具体方式仍需联系"
                  : request?.status === "delivering"
                    ? "持有人声明运送，未表示到达"
                    : "待确认"}
              </dd>
            </div>
          </dl>
          {request && (
            <div className="nbr-transaction" aria-live="polite">
              <b>{requestStatus[request.status]}</b>
              <p className="nbr-small">{request.topic}</p>
              <p className="nbr-note">
                {request.status === "submitted"
                  ? "尚无回应，不要等待此演练；可查看上方其他公共示例候选。"
                  : request.status === "accepted"
                    ? "只确认收到，尚未确认可取或运送。"
                    : request.status === "declined"
                      ? "对方暂未接受；查看其他公共候选，不等待此项。"
                      : request.status === "resolved"
                        ? "本地演练完成，不是实物到达或医疗服务记录。"
                        : "状态来自共享请求回执，不是点击即配送或设备到达。"}
              </p>
              {["ready", "delivering"].includes(request.status) && (
                <button
                  type="button"
                  className="nbr-btn nbr-btn-blue nbr-wide"
                  disabled={disabled}
                  onClick={() =>
                    dispatch({
                      type: "near-progress",
                      id: request.id,
                      actor: "self",
                      status: "resolved",
                    })
                  }
                >
                  <Check size={15} />
                  我已核实取到资源（演练）
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            className="nbr-btn nbr-btn-blue nbr-wide"
            disabled={disabled || !allowed || active}
            aria-expanded={formOpen && !active}
            onClick={() => {
              setFormOpen(!formOpen);
              setConsent(false);
            }}
          >
            <MessageCircle size={15} />
            {active
              ? "已请求联系持有人 · 等待回执"
              : allowed
                ? "请求联系资源持有人（演练）"
                : "资源请求当前未开放"}
          </button>
          {formOpen && allowed && !active && (
            <form
              className="nbr-form"
              onSubmit={event => {
                event.preventDefault();
                if (
                  disabled ||
                  !requestAllowed(state, "snow-host", "resource") ||
                  !consent ||
                  !topic.trim()
                ) {
                  notify(
                    "请写明资源核对事项，并确认这是发给雪线号资源持有人的演练请求。"
                  );
                  return;
                }
                dispatch({
                  type: "near-request",
                  target: "snow-host",
                  kind: "resource",
                  topic: topic.trim(),
                });
                setFormOpen(false);
                setTopic("");
                setConsent(false);
              }}
            >
              <label className="nbr-field" htmlFor={`${id}-resource`}>
                本次要核对的事项
                <textarea
                  id={`${id}-resource`}
                  rows={2}
                  maxLength={160}
                  value={topic}
                  onChange={event => setTopic(event.target.value)}
                  placeholder="演练：请核对 AED 在位、维护情况及可取方式"
                />
              </label>
              <label className="nbr-check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={event => setConsent(event.target.checked)}
                />
                <span>
                  确认提交给 {spot.card.carAlias}{" "}
                  对应资源持有人，不是联系车主或急救调度；此为本地演练。
                </span>
              </label>
              <button
                className="nbr-btn nbr-btn-blue nbr-wide"
                disabled={disabled || !topic.trim() || !consent}
              >
                <Send size={15} />
                确认提交资源演练请求
              </button>
            </form>
          )}
          {disabled && (
            <p className="nbr-note">
              资源信息仍可查看；绑定驾驶状态受限时不能发送演练请求。
            </p>
          )}
        </section>
      )}
      <div className="nbr-aed-fallback">
        <MapPin size={17} aria-hidden="true" />
        <p>
          <b>没有回应？查看其他公共示例候选。</b>
          <span>
            上方两处候选始终可读。真实急救不要等待应用，按 120 调度指导行动。
          </span>
        </p>
      </div>
    </section>
  );
}
