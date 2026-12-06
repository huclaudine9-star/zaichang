import { useId, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { canSee, sampleCards, type Audience, type CardKind } from "./cards";
import { nearbyScopes, scopeCaption, scopeContains } from "./geo";
import {
  allActivities,
  locked,
  memberCount,
  type Activity,
  type DemoProps,
} from "./model";
import { TopicIcon } from "./Visuals";
import ContributionSummary from "./ContributionSummary";
import "./cards.css";
import "./social-explore.css";

export type TogetherExploreProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  onActivity: (activity: Activity) => void;
  onView: (id: string, kind: CardKind, audience: Audience) => void;
  onMyActivities?: () => void;
};

const littleInvitations = [
  { id: "thanksgiving", label: "感恩社区感谢", icon: "gift" },
  { id: "christmas", label: "圣诞车内小饰品手作", icon: "gift" },
  { id: "cricket", label: "板球", icon: "sport" },
  { id: "padel", label: "板式网球", icon: "sport" },
  { id: "pickle", label: "皮克球", icon: "sport" },
  { id: "gaming", label: "王者荣耀线下同玩", icon: "game" },
];
const categories = [
  { label: "全部", value: "all", icon: "" },
  { label: "聚会娱乐", value: "party", icon: "game" },
  { label: "体育竞技", value: "sport", icon: "sport" },
  { label: "节日手作", value: "holiday", icon: "gift" },
  { label: "户外亲子", value: "outdoor", icon: "leaf" },
  { label: "音乐文化", value: "culture", icon: "music" },
];
const invitationOrder = [
  ...littleInvitations.map(item => item.id),
  "music",
  "dogs",
  "family",
  "travel",
  "camp",
];
const rank = (activity: Activity) => {
  const index = invitationOrder.indexOf(activity.id);
  return index < 0 ? invitationOrder.length : index;
};
function shanghaiDate(offset = 0) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + offset * 86400000));
}
function matchesTime(activity: Activity, filter: string) {
  if (filter === "today")
    return (
      /^(今天|今晚)/.test(activity.time) ||
      activity.time.startsWith(shanghaiDate())
    );
  if (filter === "tomorrow")
    return (
      activity.time.startsWith("明天") ||
      activity.time.startsWith(shanghaiDate(1))
    );
  return true;
}
function matchesCategory(activity: Activity, category: string) {
  if (category === "party") return activity.topic === "游戏";
  if (category === "sport") return activity.topic === "运动";
  if (category === "holiday") return activity.topic === "节日";
  if (category === "outdoor")
    return ["狗狗", "散步", "亲子", "旅行", "露营"].includes(activity.topic);
  if (category === "culture") return activity.topic === "音乐";
  return true;
}
function coverPalette(activity: Activity) {
  return activity.topic === "节日"
    ? "holiday"
    : activity.topic === "运动"
      ? "sport"
      : activity.topic === "游戏"
        ? "game"
        : "other";
}

/** Date + topic + icon is functional information, not a claimed venue photograph. */
function ActivityCover({ activity }: { activity: Activity }) {
  return (
    <span
      className={`sexplore-theme-cover sexplore-cover-${coverPalette(activity)}`}
    >
      <span className="sexplore-cover-topic">{activity.topic}</span>
      <span className="sexplore-cover-symbol" aria-hidden="true">
        <TopicIcon name={activity.icon} size={34} />
      </span>
      <span className="sexplore-cover-date">{activity.time}</span>
    </span>
  );
}

/** Every discovery CTA opens a detail; it never creates another person's registration. */
export default function TogetherExplore({
  state,
  dispatch,
  notify,
  setPhonePage,
  onActivity,
  onView,
  onMyActivities,
}: TogetherExploreProps) {
  const [category, setCategory] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const id = useId();
  const disabled = locked(state, "phone");
  const catalog = allActivities(state);
  const invitations = catalog
    .filter(activity =>
      scopeContains(activity.area ?? activity.place, state.place)
    )
    .sort((a, b) => {
      const aNew = littleInvitations.some(item => item.id === a.id);
      const bNew = littleInvitations.some(item => item.id === b.id);
      return (
        Number(bNew) - Number(aNew) ||
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        rank(a) - rank(b)
      );
    });
  const shown = invitations.filter(activity => {
    if (
      !matchesCategory(activity, category) ||
      !matchesTime(activity, timeFilter)
    )
      return false;
    const registered = state.registrations.includes(activity.id);
    const ended = state.ended.includes(activity.id);
    if (statusFilter === "open")
      return (
        !ended &&
        !registered &&
        memberCount(state, activity) < activity.capacity
      );
    if (statusFilter === "joined") return registered;
    if (statusFilter === "ended") return ended;
    return true;
  });
  const joined = invitations.filter(activity =>
    state.registrations.includes(activity.id)
  );
  const allJoined = catalog.filter(activity =>
    state.registrations.includes(activity.id)
  );
  const shortcuts = littleInvitations.flatMap(item => {
    const activity = invitations.find(activity => activity.id === item.id);
    return activity ? [{ ...item, activity }] : [];
  });
  // Public host previews never read the user's own private card or member-only profiles.
  const publicHosts = sampleCards.filter(
    card =>
      card.id !== "self" &&
      canSee(card.carVisibility, "nearby", false) &&
      canSee(card.profileVisibility, "nearby", false)
  );
  const openActivity = (activity: Activity) => {
    if (!disabled) onActivity(activity);
  };
  const openMine = () => {
    if (disabled) return;
    if (!allJoined.length) {
      notify("还没有演示报名或组局 · 继续看看精选活动，也可以自己发起一局");
      return;
    }
    if (onMyActivities) onMyActivities();
    else openActivity(allJoined[0]);
  };
  const resetFilters = () => {
    setCategory("all");
    setTimeFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="sexplore sexplore-together sexplore-compact">
      <header className="sexplore-header">
        <div>
          <span className="sexplore-eyebrow">GO OUT TOGETHER</span>
          <h2>一起出去玩</h2>
          <p>在此时此地，参与一件共同的小事。</p>
        </div>
        <span className="sexplore-header-symbol" aria-hidden="true">
          <Users size={25} strokeWidth={1.7} />
        </span>
      </header>
      <section className="sexplore-featured" aria-labelledby={`${id}-featured`}>
        <div className="sexplore-heading">
          <h3 id={`${id}-featured`}>
            <Sparkles size={16} aria-hidden="true" />
            精选活动
          </h3>
          <span>{scopeCaption(state.place)}</span>
        </div>
        <p className="sexplore-featured-caption">
          {state.place} ·
          写一句感谢、做个小饰品，或约一场球。先看清条件，再一起出发。
        </p>
        {shortcuts.length > 0 ? (
          <div className="sexplore-shortcut-list" aria-label="精彩小邀请">
            {shortcuts.map(item => (
              <button
                type="button"
                key={item.id}
                disabled={disabled}
                onClick={() => openActivity(item.activity)}
              >
                <TopicIcon name={item.icon} size={25} />
                <span>
                  <b>{item.label}</b>
                  <small>{item.activity.time}</small>
                </span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <p className="sexplore-caption">
            当前范围暂无精选小邀请，可以先自己发起一局。
          </p>
        )}
        <div className="sexplore-entry-pair">
          <button
            type="button"
            className="sexplore-button sexplore-button-primary"
            disabled={disabled}
            onClick={() => setPhonePage("create")}
          >
            <Plus size={17} aria-hidden="true" />
            <span>
              <b>我要组局</b>
              <small>发起本地演示活动</small>
            </span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="sexplore-button"
            disabled={disabled}
            onClick={openMine}
          >
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>
              <b>我的活动</b>
              <small>
                {allJoined.length
                  ? `${allJoined.length} 场本地演示参与`
                  : "先看看，再决定"}
              </small>
            </span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </section>
      <section
        className="sexplore-section"
        aria-labelledby={`${id}-invitations`}
      >
        <div className="sexplore-heading">
          <h3 id={`${id}-invitations`}>选一场，一起出去玩</h3>
          <span>安静参加也欢迎</span>
        </div>
        <div className="sexplore-filters" aria-label="按活动分类筛选">
          {categories.map(item => (
            <button
              type="button"
              key={item.value}
              aria-pressed={category === item.value}
              className={category === item.value ? "sexplore-active" : ""}
              onClick={() => setCategory(item.value)}
            >
              {item.icon && <TopicIcon name={item.icon} size={14} />}
              {item.label}
            </button>
          ))}
        </div>
        <div className="sexplore-refinements">
          <label>
            <MapPin size={12} aria-hidden="true" />
            <span className="sexplore-visually-hidden">地点范围</span>
            <select
              aria-label="活动地点范围"
              value={state.place}
              disabled={disabled}
              onChange={event =>
                dispatch({ type: "patch", data: { place: event.target.value } })
              }
            >
              {nearbyScopes.map(scope => (
                <option key={scope} value={scope}>
                  {scope === "上海市" ? "上海市 · 含本地" : scope}
                </option>
              ))}
            </select>
          </label>
          <label>
            <Clock3 size={12} aria-hidden="true" />
            <span className="sexplore-visually-hidden">活动时间</span>
            <select
              aria-label="活动时间"
              value={timeFilter}
              onChange={event => setTimeFilter(event.target.value)}
            >
              <option value="all">时间 · 全部</option>
              <option value="today">今天 / 今晚</option>
              <option value="tomorrow">明天</option>
            </select>
          </label>
          <label>
            <span className="sexplore-visually-hidden">报名状态</span>
            <select
              aria-label="报名状态"
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
            >
              <option value="all">报名状态</option>
              <option value="open">可报名</option>
              <option value="joined">已报名</option>
              <option value="ended">已结束</option>
            </select>
          </label>
        </div>
        <p className="sexplore-caption" aria-live="polite">
          {state.place} · {shown.length} 场活动 ·
          精选优先，时间、地点与人数均为演示
        </p>
        {shown.length === 0 && (
          <div className="sexplore-empty" role="status">
            <MapPin size={24} aria-hidden="true" />
            <p>当前范围暂无符合筛选的活动，换个条件试试。</p>
            <button
              type="button"
              className="sexplore-button"
              onClick={resetFilters}
            >
              继续看全部精选
            </button>
            <button
              type="button"
              className="sexplore-button sexplore-button-primary"
              disabled={disabled}
              onClick={() => setPhonePage("create")}
            >
              我要组局
            </button>
          </div>
        )}
        <div className="sexplore-invitation-list">
          {shown.map(activity => {
            const registered = state.registrations.includes(activity.id);
            const ended = state.ended.includes(activity.id);
            const members = memberCount(state, activity);
            const remaining = Math.max(0, activity.capacity - members);
            const host = publicHosts.find(card =>
              card.activityIds.includes(activity.id)
            );
            return (
              <article className="sexplore-invitation" key={activity.id}>
                <button
                  type="button"
                  className="sexplore-invitation-photo"
                  aria-label={`查看${activity.title}活动详情`}
                  disabled={disabled}
                  onClick={() => openActivity(activity)}
                >
                  {activity.image ? (
                    <>
                      <img
                        src={activity.image}
                        alt={`${activity.topic}活动场景示意`}
                        loading="lazy"
                      />
                      <span className="sexplore-photo-note">示意照片</span>
                    </>
                  ) : (
                    <ActivityCover activity={activity} />
                  )}
                </button>
                <div className="sexplore-invitation-body">
                  <div className="sexplore-invitation-title">
                    <h4>{activity.title}</h4>
                    <span className="sexplore-mini-label">
                      {activity.topic} · {activity.subtitle}
                    </span>
                  </div>
                  <dl className="sexplore-activity-meta">
                    <div>
                      <dt>
                        <Clock3 size={12} aria-hidden="true" />
                        <span className="sexplore-visually-hidden">时间</span>
                      </dt>
                      <dd>
                        {activity.time} · {activity.duration}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <MapPin size={12} aria-hidden="true" />
                        <span className="sexplore-visually-hidden">场地</span>
                      </dt>
                      <dd>{activity.place}</dd>
                    </div>
                  </dl>
                  <p className="sexplore-condition">
                    <b>条件：</b>
                    {activity.condition}
                  </p>
                  {activity.id === "thanksgiving" && (
                    <p className="sexplore-category-note">免费邻里感谢 · 不要求赠credits</p>
                  )}
                  {activity.id === "christmas" && (
                    <p className="sexplore-category-note">材料与组织服务 · 示例费用见详情</p>
                  )}
                  <div className="sexplore-registration-line">
                    <span>
                      <Users size={12} aria-hidden="true" />
                      {members} / {activity.capacity} 人
                    </span>
                    <b>
                      {ended
                        ? "已结束"
                        : registered
                          ? "本次已报名"
                          : remaining === 0
                            ? "名额已满"
                            : `可报名 · 余 ${remaining} 位`}
                    </b>
                  </div>
                  {host && (
                    <button
                      type="button"
                      className="sexplore-host-link"
                      disabled={disabled}
                      onClick={() => onView(host.id, "person", "nearby")}
                    >
                      <UserRound size={12} aria-hidden="true" />
                      {host.nickname} · 公开主办资料
                      <ArrowRight size={12} aria-hidden="true" />
                    </button>
                  )}
                  {host && (
                    <ContributionSummary state={state} actor={host.id} audience="nearby" compact />
                  )}
                </div>
                <div className="sexplore-action-pair">
                  <button
                    type="button"
                    className="sexplore-button"
                    disabled={disabled}
                    onClick={() => openActivity(activity)}
                  >
                    查看详情
                  </button>
                  <button
                    type="button"
                    className="sexplore-button sexplore-button-primary"
                    disabled={disabled}
                    onClick={() => openActivity(activity)}
                  >
                    {registered
                      ? "查看我的参与"
                      : ended
                        ? "查看本场状态"
                        : remaining === 0
                          ? "查看名额状态"
                          : "加入 · 先核对"}
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      {joined.length > 0 && (
        <details className="sexplore-my-together sexplore-joined-summary">
          <summary>
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              <b>已报名摘要 · 本范围 {joined.length} 场</b>
              <small>选一场查看本次参与，组局也计入本人参与</small>
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="sexplore-joined-list">
            {joined.map(activity => (
              <button
                type="button"
                key={activity.id}
                className="sexplore-joined-row"
                disabled={disabled}
                onClick={() => openActivity(activity)}
              >
                {activity.image ? (
                  <img src={activity.image} alt="活动场景示意" loading="lazy" />
                ) : (
                  <i className="sexplore-joined-symbol" aria-hidden="true">
                    <TopicIcon name={activity.icon} size={22} />
                  </i>
                )}
                <span>
                  <b>{activity.title}</b>
                  <small>
                    {activity.time} · 本人同行{" "}
                    {state.partySizes[activity.id] ?? 1} 人
                  </small>
                  <em>
                    {state.ended.includes(activity.id)
                      ? "本场已结束"
                      : "本次已报名"}
                  </em>
                </span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
        </details>
      )}
      <div className="sexplore-permission-note">
        <ShieldCheck size={16} aria-hidden="true" />
        <p>
          公共地点只是提案，开放、预约与费用需先核对。演示筛选不依据实时定位，也不保证附近已有开放场地。
        </p>
      </div>
      {disabled && (
        <p className="sexplore-warning" role="status">
          绑定驾驶状态受限，请安全驻车并主动恢复后再查看或互动。
        </p>
      )}
      <footer className="sexplore-footer">
        查看与加入入口只打开详情，明确确认后才报名。我要组局仅保存本地演示活动；不会自动加好友、开放私有资料或发布真实公开帖子。所有活动场地未经真实审核。
      </footer>
    </div>
  );
}
