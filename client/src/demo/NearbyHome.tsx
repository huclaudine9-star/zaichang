import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Car,
  Check,
  ChevronDown,
  Clock3,
  HeartPulse,
  List,
  Map,
  MapPin,
  Package,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { canSee, type Audience, type CardKind } from "./cards";
import { CarArtwork } from "./CardStudio";
import {
  activities,
  memberCount,
  type Activity,
  type DemoProps,
} from "./model";
import { parkingCards, type ParkingSpot } from "./nearby";
import "./nearby-home.css";

type NearbyHomeProps = Pick<
  DemoProps,
  "state" | "dispatch" | "setPhonePage"
> & {
  onView: (id: string, kind: CardKind, audience: Audience) => void;
  onActivity: (activity: Activity) => void;
};
const places = ["湖畔公园", "城市驿站"];
const filters = ["全部", "兴趣相关", "资源登记"] as const;
type Filter = (typeof filters)[number];

// Category is derived only from the public vehicle description, not an inferred model.
function vehicleCategory(description: string) {
  if (!description.trim() || /未公开|不公开|保密/.test(description))
    return "车型未公开";
  if (/SUV|越野/i.test(description)) return "SUV";
  if (/MPV|多用途|商务车/i.test(description)) return "MPV";
  if (/旅行车/.test(description)) return "旅行车";
  if (/轿车/.test(description)) return "轿车";
  if (/皮卡/.test(description)) return "皮卡";
  if (/房车/.test(description)) return "房车";
  return "其他车型";
}

function related(ownText: string, spot: ParkingSpot) {
  const publicText = [...spot.card.features, ...spot.card.carHooks].join(" ");
  return [
    "收纳",
    "整理",
    "露营",
    "出行",
    "装备",
    "贴纸",
    "角色",
    "音乐",
    "短途",
    "野餐",
  ].some(token => ownText.includes(token) && publicText.includes(token));
}

export default function NearbyHome({
  state,
  dispatch,
  onView,
  onActivity,
  setPhonePage,
}: NearbyHomeProps) {
  const [view, setView] = useState<"map" | "list">("map");
  const [filter, setFilter] = useState<Filter>("全部");
  const parkingRef = useRef<HTMLElement>(null);
  const spots = parkingCards(state).filter(spot =>
    canSee(
      spot.card.carVisibility,
      spot.card.id === "self" ? "self" : "nearby",
      false
    )
  );
  const publicSpots = spots.filter(spot => spot.card.id !== "self");
  // Filter on permission before accessing any profile fields for rendering.
  const publicOwners = publicSpots.filter(spot =>
    canSee(spot.card.profileVisibility, "nearby", false)
  );
  const publicStickers = publicSpots.filter(
    spot => spot.card.stickerPublic && spot.card.drivingSticker.trim()
  );
  const willingCars = publicSpots.filter(
    spot => spot.presencePublic && spot.presence === "愿意聊车" && spot.chatOpen
  );
  const categories = publicSpots.reduce<Record<string, number>>(
    (result, spot) => {
      const category = vehicleCategory(spot.card.vehicleForm);
      result[category] = (result[category] ?? 0) + 1;
      return result;
    },
    {}
  );
  const distribution = Object.entries(categories);
  const ownCarText = [...state.carFeatures, ...state.carConversationHooks].join(
    " "
  );
  const shown = spots.filter(
    spot =>
      filter === "全部" ||
      (filter === "兴趣相关" && related(ownCarText, spot)) ||
      (filter === "资源登记" && spot.resourceOpen)
  );
  const nearbyActivities = activities.filter(activity =>
    activity.place.startsWith(state.place)
  );

  useEffect(() => {
    setFilter("全部");
  }, [state.place]);

  const openCar = (spot: ParkingSpot) => {
    dispatch({ type: "patch", data: { selectedNearby: spot.card.id } });
    onView(spot.card.id, "car", spot.card.id === "self" ? "self" : "nearby");
  };
  const changePlace = (place: string) => {
    if (place === state.place) return;
    setFilter("全部");
    // Shared reducer revokes the old confirmation, location and discoverability.
    dispatch({ type: "patch", data: { place } });
  };

  const activityRow = (activity: Activity) => (
    <button
      className="nbh-activity"
      type="button"
      key={activity.id}
      onClick={() => onActivity(activity)}
    >
      <img src={activity.image} alt="活动场景示意" loading="lazy" />
      <span className="nbh-row-copy">
        <b>{activity.title}</b>
        <small>
          <Clock3 size={11} aria-hidden="true" />
          {activity.time} · {memberCount(state, activity)}/{activity.capacity}{" "}
          人
        </small>
        {state.registrations.includes(activity.id) && <em>本次已报名</em>}
      </span>
      <ArrowRight size={15} aria-hidden="true" />
    </button>
  );

  return (
    <div className="nbh">
      <header className="nbh-header">
        <div>
          <h2>附近</h2>
          <p>附近的车，可能正好能帮上一把。</p>
        </div>
        <span className="nbh-location">
          <MapPin size={13} aria-hidden="true" />
          {state.place}
        </span>
      </header>

      <section
        ref={parkingRef}
        className="nbh-parking"
        aria-labelledby="nbh-parking-title"
      >
        <div className="nbh-heading">
          <h3 id="nbh-parking-title">
            <Car size={18} aria-hidden="true" />
            附近停车场
          </h3>
          <span className="nbh-heading-note">从一辆车开始</span>
        </div>
        <div className="nbh-place-tabs" aria-label="切换附近停车场">
          {places.map(place => (
            <button
              type="button"
              key={place}
              aria-pressed={state.place === place}
              className={state.place === place ? "nbh-active" : ""}
              onClick={() => changePlace(place)}
            >
              <MapPin size={13} aria-hidden="true" />
              {place}
            </button>
          ))}
        </div>

        <div className="nbh-stats" aria-label="本场公开车卡统计">
          <div>
            <b>{publicSpots.length}</b>
            <span>公开车卡</span>
          </div>
          <div>
            <b>{publicOwners.length}</b>
            <span>公开车主</span>
          </div>
          <div>
            <b>{willingCars.length}</b>
            <span>愿意聊车</span>
          </div>
        </div>
        <div className="nbh-distribution" aria-label="公开车卡车型类别分布">
          <span className="nbh-distribution-title">车型类别</span>
          {distribution.length ? (
            <div className="nbh-distribution-data">
              <div className="nbh-distribution-bar" aria-hidden="true">
                {distribution.map(([category, count], index) => (
                  <span
                    key={category}
                    className={`nbh-category-${index % 5}`}
                    style={{ flexGrow: count }}
                  />
                ))}
              </div>
              <div className="nbh-distribution-legend">
                {distribution.map(([category, count], index) => (
                  <span key={category}>
                    <i className={`nbh-category-${index % 5}`} />
                    {category}
                    <b>{count}</b>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <span className="nbh-muted">暂无公开车卡</span>
          )}
        </div>
        <p className="nbh-stat-footnote">
          展示样例 · 仅按本场公开车卡统计，不含本人预览
        </p>

        <div className="nbh-browser-toolbar">
          <div className="nbh-filters" aria-label="筛选附近车辆">
            {filters.map(value => (
              <button
                type="button"
                key={value}
                aria-pressed={filter === value}
                className={filter === value ? "nbh-active" : ""}
                onClick={() => setFilter(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="nbh-view-toggle" aria-label="停车场展示方式">
            <button
              type="button"
              aria-label="区位图"
              aria-pressed={view === "map"}
              className={view === "map" ? "nbh-active" : ""}
              onClick={() => setView("map")}
            >
              <Map size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="紧凑列表"
              aria-pressed={view === "list"}
              className={view === "list" ? "nbh-active" : ""}
              onClick={() => setView("list")}
            >
              <List size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        {filter !== "全部" && (
          <p className="nbh-filter-note">
            {filter === "兴趣相关"
              ? "按公开车卡的话题与特征匹配"
              : "登记资源是否可取，仍需持有人确认"}
          </p>
        )}
        {shown.length ? (
          view === "map" ? (
            <div
              className="nbh-map"
              aria-label={`${state.place}停车场区位图，点击车辆查看详情`}
            >
              <svg
                className="nbh-map-structure"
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
                <path
                  d="M0 225 Q60 185 100 240 T180 270 V300 H0Z"
                  fill="#d2e2ef"
                />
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
              <span className="nbh-map-title">
                <MapPin size={10} aria-hidden="true" />
                {state.place} · 区位图
              </span>
              <span className="nbh-map-lane">公共通道</span>
              {shown.map(spot => (
                <button
                  type="button"
                  key={spot.card.id}
                  className={`nbh-map-pin ${spot.card.id === "self" ? "nbh-own-pin" : ""}`}
                  style={
                    { left: `${spot.x}%`, top: `${spot.y}%` } as CSSProperties
                  }
                  aria-label={`查看${spot.card.id === "self" ? "本人预览" : spot.card.carAlias}的详情，${spot.locationPublic || spot.card.id === "self" ? spot.zone : "区位未公开"}`}
                  onClick={() => openCar(spot)}
                >
                  <span className="nbh-pin-art">
                    <CarArtwork skin={spot.card.skin} compact />
                  </span>
                  <b>{spot.card.id === "self" ? "我 · 仅自己" : spot.slot}</b>
                  <span>
                    {spot.card.id === "self" ? "本人预览" : spot.card.carAlias}
                  </span>
                </button>
              ))}
              <span className="nbh-map-hint">
                点车辆，直接看详情 <ArrowRight size={11} aria-hidden="true" />
              </span>
            </div>
          ) : (
            <div className="nbh-car-list" aria-label="附近车辆紧凑列表">
              {shown.map(spot => (
                <button
                  type="button"
                  className="nbh-car-row"
                  key={spot.card.id}
                  onClick={() => openCar(spot)}
                >
                  <span className="nbh-car-art">
                    <CarArtwork skin={spot.card.skin} compact />
                  </span>
                  <span className="nbh-row-copy">
                    <b>{spot.card.carAlias}</b>
                    <small>
                      {spot.card.id === "self"
                        ? "本人预览 · 仅自己"
                        : `${vehicleCategory(spot.card.vehicleForm)} · ${spot.slot}`}
                    </small>
                    <span className="nbh-car-topic">
                      {spot.card.features.slice(0, 2).join(" · ")}
                    </span>
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="nbh-empty">
            <Car size={23} aria-hidden="true" />
            <b>这个筛选下还没有车辆</b>
            <button type="button" onClick={() => setFilter("全部")}>
              查看全部
            </button>
          </div>
        )}
        <p className="nbh-map-caption">
          {shown.length} 张车卡
          {state.myCarConfirmed && shown.some(spot => spot.card.id === "self")
            ? " · 含本人私密预览"
            : ""}{" "}
          · 点位或列表均可打开详情
        </p>
      </section>

      <section className="nbh-help" aria-labelledby="nbh-help-title">
        <div className="nbh-heading">
          <h3 id="nbh-help-title">附近需要帮一把</h3>
          <span className="nbh-help-label">先解决具体需要</span>
        </div>
        <p>挪车、找物资、现场借工具，不必先交朋友。</p>
        <div className="nbh-help-shortcuts">
          <button type="button" onClick={() => setPhonePage("help")}>
            <Package size={19} aria-hidden="true" />
            <b>找物资</b>
            <small>查看登记资源</small>
          </button>
          <button
            type="button"
            onClick={() => {
              setView("list");
              setFilter("全部");
              parkingRef.current?.scrollIntoView({ block: "start" });
            }}
          >
            <Car size={19} aria-hidden="true" />
            <b>挪车联系</b>
            <small>选车后联系接收人</small>
          </button>
          <button type="button" onClick={() => setPhonePage("help")}>
            <Wrench size={19} aria-hidden="true" />
            <b>现场借工具</b>
            <small>先核对能否提供</small>
          </button>
        </div>
        <button
          type="button"
          className="nbh-help-entry"
          onClick={() => setPhonePage("help")}
        >
          查看附近互助资源
          <ArrowRight size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="nbh-aed-link"
          onClick={() => {
            dispatch({ type: "patch", data: { helpTab: "aed" } });
            setPhonePage("help");
          }}
        >
          <HeartPulse size={15} aria-hidden="true" />
          <b>AED 快速查询</b>
          <small>演练，不用于真实急救</small>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </section>

      <section className="nbh-secondary" aria-labelledby="nbh-owners-title">
        <div className="nbh-heading">
          <h3 id="nbh-owners-title">
            <UserRound size={16} aria-hidden="true" />
            公开车主同好
          </h3>
          <span className="nbh-heading-note">{publicOwners.length} 位</span>
        </div>
        {publicOwners.length ? (
          publicOwners.map(spot => (
            <button
              type="button"
              key={spot.card.id}
              className="nbh-owner-row"
              onClick={() => openCar(spot)}
            >
              <span className="nbh-owner-icon">
                <UserRound size={18} aria-hidden="true" />
              </span>
              <span className="nbh-row-copy">
                <b>
                  {spot.card.nickname}
                  <span className="nbh-owner-car">{spot.card.carAlias}</span>
                </b>
                <span className="nbh-interests">
                  {spot.card.hobbies.slice(0, 3).join(" · ")}
                </span>
                <p>{spot.card.bio}</p>
                <small>{spot.card.pace}</small>
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ))
        ) : (
          <p className="nbh-secondary-empty">
            本场暂时没有公开的车主资料，仍可看看车卡。
          </p>
        )}
      </section>

      <section className="nbh-secondary" aria-labelledby="nbh-activities-title">
        <div className="nbh-heading">
          <h3 id="nbh-activities-title">
            <Users size={16} aria-hidden="true" />
            推荐活动
          </h3>
          <span className="nbh-heading-note">有兴趣再参加</span>
        </div>
        {nearbyActivities.slice(0, 2).map(activityRow)}
        {nearbyActivities.length > 2 && (
          <details className="nbh-more-activities" key={state.place}>
            <summary>
              再看 {nearbyActivities.length - 2} 个活动
              <ChevronDown size={13} aria-hidden="true" />
            </summary>
            {nearbyActivities.slice(2).map(activityRow)}
          </details>
        )}
        {!nearbyActivities.length && (
          <p className="nbh-secondary-empty">本场暂无推荐活动。</p>
        )}
      </section>

      {publicStickers.length > 0 && (
        <details className="nbh-expression" key={`expression-${state.place}`}>
          <summary>
            <span>车贴与表达</span>
            <small>看看车主喜欢什么</small>
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          {publicStickers.map(spot => (
            <button
              type="button"
              className="nbh-sticker-row"
              key={spot.card.id}
              onClick={() => openCar(spot)}
            >
              <span>
                <b>“{spot.card.drivingSticker}”</b>
                <small>{spot.card.carAlias}</small>
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ))}
        </details>
      )}

      <details className="nbh-my-confirm" key={`confirm-${state.place}`}>
        <summary>
          <Car size={16} aria-hidden="true" />
          <span>
            <b>我的车辆 · 本人确认</b>
            <small>
              {state.myCarConfirmed
                ? "已加入本场私密预览"
                : "确认后，仅自己预览"}
            </small>
          </span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="nbh-confirm-body">
          <p>
            只把我的车加入当前 {state.place}{" "}
            的模拟预览，不代表对外公开；换场会撤回旧确认。
          </p>
          {state.myCarConfirmed ? (
            <div className="nbh-confirm-actions">
              <button
                type="button"
                className="nbr-btn"
                onClick={() => onView("self", "car", "self")}
              >
                查看本人预览
                <ArrowRight size={13} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="nbr-btn"
                onClick={() =>
                  dispatch({
                    type: "patch",
                    data: {
                      myCarConfirmed: false,
                      selectedNearby: publicSpots[0]?.card.id ?? "",
                    },
                  })
                }
              >
                撤回预览
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="nbr-btn nbr-btn-blue nbr-wide"
              onClick={() => {
                dispatch({
                  type: "patch",
                  data: { myCarConfirmed: true, selectedNearby: "self" },
                });
                setFilter("全部");
              }}
            >
              <Check size={14} aria-hidden="true" />
              我是本人，确认本场预览
            </button>
          )}
          <small>本地模拟确认，不是现场车辆认证，也不更改公开开关。</small>
        </div>
      </details>
    </div>
  );
}
