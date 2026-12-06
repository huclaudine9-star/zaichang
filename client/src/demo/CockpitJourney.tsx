import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  MapPin,
  Navigation,
  Plus,
  Smartphone,
  Ticket,
  X,
} from "lucide-react";
import { allActivities, locked, type Activity, type DemoProps } from "./model";
import { nearbyScopes, scopeCaption, scopeContains } from "./geo";
import "./cockpit-journey.css";

type Props = Pick<DemoProps, "state" | "dispatch" | "notify"> & {
  view: "journey" | "nearby";
  targetId: string | null;
  onSelectTarget: (activity: Activity) => void;
  onShowNearby: () => void;
  onPreparation: (activity: Activity) => void;
  onPhoneActivities: (page: "together" | "create") => void;
  renderActivityTicket: (props: { activity: Activity }) => ReactNode;
  renderNavigationSummary: (props: { activity: Activity }) => ReactNode;
};

/** Private stop IDs are not registrations, invitations, permissions or a route. */
export default function CockpitJourney({
  state,
  dispatch,
  notify,
  view,
  targetId,
  onSelectTarget,
  onShowNearby,
  onPreparation,
  onPhoneActivities,
  renderActivityTicket,
  renderNavigationSummary,
}: Props) {
  const isLocked = locked(state, "cockpit");
  if (isLocked) return null;
  const catalog = allActivities(state);
  const nearby = catalog.filter(activity =>
    scopeContains(activity.area ?? activity.place, state.place)
  );
  const stops = state.plannedStops.flatMap(id => {
    const activity = catalog.find(item => item.id === id);
    return activity ? [activity] : [];
  });
  const registrations = catalog.filter(activity =>
    state.registrations.includes(activity.id)
  );
  const target = stops.find(
    activity => activity.id === targetId && activity.id === state.selected
  );
  const toggleStop = (activity: Activity) => {
    if (isLocked) return;
    dispatch({ type: "plan-stop", id: activity.id });
    notify(
      state.plannedStops.includes(activity.id)
        ? "已移出私人行程草稿，报名与导航状态未改变。"
        : "已加入私人行程草稿，不等于报名，未公开或启动导航。"
    );
  };
  const stopCard = (activity: Activity, planned: boolean) => (
    <article
      className="cj-stop"
      key={activity.id}
      aria-label={`${activity.title} · ${planned ? "私人行程草稿" : "公共活动"}`}
    >
      {renderActivityTicket({ activity })}
      <div className="cj-stop-actions">
        <span className="cj-stop-state">
          {planned ? <Check size={13} /> : <MapPin size={13} />}
          {planned ? "私人草稿 · 非报名凭证" : "公共组局示例"}
        </span>
        {planned && view === "journey" && (
          <button
            className="cj-target-button"
            aria-pressed={target?.id === activity.id}
            onClick={() => {
              if (!isLocked) onSelectTarget(activity);
            }}
          >
            <Navigation size={14} />
            {target?.id === activity.id ? "已选择公共目标" : "选择公共目标"}
          </button>
        )}
        <button
          className={`cj-plan-button ${planned ? "is-planned" : ""}`}
          aria-pressed={planned}
          aria-label={`${planned ? "移出行程" : "加入行程草稿"}：${activity.title}`}
          onClick={() => toggleStop(activity)}
        >
          {planned ? <X size={14} /> : <Plus size={14} />}
          {planned ? "移出行程" : "加入行程草稿"}
        </button>
      </div>
    </article>
  );

  return (
    <div
      className="cj"
      aria-label={view === "journey" ? "私人行程管理" : "中控附近公共活动"}
    >
      <div className="cj-heading">
        <div className="cockpit-page-heading cockpit-heading-compact">
          <span className="cockpit-eyebrow">
            {view === "journey"
              ? "THIS TRIP, JUST FOR YOU"
              : "PUBLIC MEETING POINTS NEARBY"}
          </span>
          <h1>
            {view === "journey" ? "我的行程" : "附近活动"}
            <span>{view === "journey" ? stops.length : nearby.length}</span>
          </h1>
          <p>
            {view === "journey"
              ? "先留几个想去的集合点，按自己的节奏决定。"
              : "看看公共集合点，感兴趣的先存进此行。"}
          </p>
        </div>
        <button
          className="cockpit-text-button"
          onClick={() => {
            if (!isLocked) onPhoneActivities("create");
          }}
        >
          手机组局 <Smartphone size={15} />
        </button>
      </div>
      {view === "nearby" ? (
        <>
          <div className="cj-scope" aria-label="附近活动范围">
            <MapPin size={15} />
            {nearbyScopes.map(scope => (
              <button
                key={scope}
                aria-pressed={state.place === scope}
                className={state.place === scope ? "active" : ""}
                onClick={() => {
                  if (!isLocked)
                    dispatch({ type: "patch", data: { place: scope } });
                }}
              >
                {scope}
              </button>
            ))}
            <span>{scopeCaption(state.place)}</span>
          </div>
          <p className="cj-boundary">
            加入行程只是私人草稿；报名、场地核对与完整组局在手机完成。
          </p>
          <div className="cj-list" aria-label="公共活动列表">
            {nearby.map(activity =>
              stopCard(activity, state.plannedStops.includes(activity.id))
            )}
          </div>
          {nearby.length === 0 && (
            <p className="cj-empty">
              这个范围暂时没有公共组局示例。可切换上海市，或在手机发起组局。
            </p>
          )}
          <button
            className="cockpit-text-button"
            onClick={() => {
              if (!isLocked) onPhoneActivities("together");
            }}
          >
            手机完整发现与报名 <Smartphone size={15} />
          </button>
        </>
      ) : (
        <>
          <div className="cj-boundary cj-private-note">
            <Ticket size={16} />
            <p>
              <strong>私人行程草稿，不等于报名。</strong>{" "}
              不公开、不预约、不改资源；刷新或重置清除。选择公共目标后也只演练提交与回执，未启动实际路线。
            </p>
          </div>
          <div className={`cj-journey-grid ${target ? "has-target" : ""}`}>
            <div className="cj-list" aria-label="已计划集合点">
              {stops.map(activity => stopCard(activity, true))}
              {stops.length === 0 && (
                <div className="cj-empty">
                  <h2>还没保存集合点</h2>
                  <p>不需要先报名，也能浏览附近的公共活动。</p>
                  <button
                    className="cockpit-button cockpit-button-yellow"
                    onClick={() => {
                      if (!isLocked) onShowNearby();
                    }}
                  >
                    看附近活动 <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
            {target && (
              <aside aria-label="选中的公共目标">
                {renderNavigationSummary({ activity: target })}
              </aside>
            )}
          </div>
          {stops.length > 0 && (
            <button
              className="cockpit-text-button"
              onClick={() => {
                if (!isLocked) onShowNearby();
              }}
            >
              再找一个集合点 <ArrowRight size={15} />
            </button>
          )}
          <section
            className="cj-registrations"
            aria-label="已报名事项与草稿独立"
          >
            <h2>
              已报名事项 <span>{registrations.length}</span>
            </h2>
            {registrations.length ? (
              registrations.map(activity => (
                <div className="cj-registration" key={activity.id}>
                  <div>
                    <strong>{activity.title}</strong>
                    <p>
                      {activity.time} ·{" "}
                      {state.ended.includes(activity.id) ? "已结束" : "已报名"}
                    </p>
                  </div>
                  <button
                    className="cockpit-button cockpit-button-outline"
                    onClick={() => {
                      if (!isLocked) onPreparation(activity);
                    }}
                  >
                    本人准备 / 取消 <ArrowRight size={15} />
                  </button>
                </div>
              ))
            ) : (
              <p className="cockpit-caption">
                暂无报名；上方保存的集合点不会占用活动名额。
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
