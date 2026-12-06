import { useId, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  MapPin,
  ShieldCheck,
  UserRound,
  Users,
  VolumeX,
} from "lucide-react";
import { canSee, sampleCards, type Audience, type CardKind } from "./cards";
import {
  activities,
  locked,
  memberCount,
  optionalTasks,
  type Activity,
  type DemoProps,
} from "./model";
import { CarArtwork } from "./UnifiedCard";
import { TopicIcon } from "./Visuals";
import "./cards.css";
import "./social-explore.css";

export type TogetherExploreProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  onActivity: (activity: Activity) => void;
  onView: (id: string, kind: CardKind, audience: Audience) => void;
};

const themes = [
  { label: "全部", topic: "全部", icon: "all" },
  { label: "旅行", topic: "旅行", icon: "map" },
  { label: "周末露营", topic: "露营", icon: "tent" },
  { label: "一起带娃", topic: "亲子", icon: "leaf" },
  { label: "音乐", topic: "音乐", icon: "music" },
  { label: "遛狗", topic: "狗狗", icon: "dog" },
];
const invitationOrder = ["travel", "camp", "family", "music", "dogs"];
const themeLabel = (activity: Activity) =>
  themes.find(theme => theme.topic === activity.topic)?.label ?? activity.topic;

/** Discovery never joins an activity or grants membership; the existing detail owns consent. */
export default function TogetherExplore({
  state,
  onActivity,
  onView,
}: TogetherExploreProps) {
  const [topic, setTopic] = useState("全部");
  const id = useId();
  const disabled = locked(state, "phone");
  const invitations = [...activities].sort(
    (a, b) => invitationOrder.indexOf(a.id) - invitationOrder.indexOf(b.id)
  );
  const shown = invitations.filter(
    activity => topic === "全部" || activity.topic === topic
  );
  const joined = invitations.filter(activity =>
    state.registrations.includes(activity.id)
  );
  // No self card and no member-only profile is read to make a public suggestion.
  const publicHosts = sampleCards.filter(
    card =>
      card.id !== "self" &&
      canSee(card.carVisibility, "nearby", false) &&
      canSee(card.profileVisibility, "nearby", false)
  );
  const openActivity = (activity: Activity) => {
    if (!disabled) onActivity(activity);
  };

  return (
    <div className="sexplore sexplore-together">
      <header className="sexplore-header">
        <div>
          <span className="sexplore-eyebrow">SIDE BY SIDE</span>
          <h2>结伴做事</h2>
          <p>有一件共同的小事，相遇就不必硬聊。</p>
        </div>
        <span className="sexplore-header-symbol" aria-hidden="true">
          <Users size={25} strokeWidth={1.7} />
        </span>
      </header>

      <section className="sexplore-intro" aria-label="按自己的节奏结伴">
        <h1>先一起做点什么。</h1>
        <p>旅行、周末露营、一起带娃——也可以只是带首歌来，坐一会儿。</p>
        <div className="sexplore-tags">
          <span>
            <VolumeX size={12} aria-hidden="true" />
            安静参加也欢迎
          </span>
          <span>
            <ShieldCheck size={12} aria-hidden="true" />
            公共场地 · 先核对
          </span>
        </div>
      </section>

      {joined.length > 0 && (
        <details className="sexplore-my-together">
          <summary>
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              <b>我的结伴 · {joined.length} 个演示报名</b>
              <small>展开选一场，查看详情与本次参与状态</small>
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
                <img src={activity.image} alt="活动场景示意" loading="lazy" />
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

      <section
        className="sexplore-section"
        aria-labelledby={`${id}-invitations`}
      >
        <div className="sexplore-heading">
          <h3 id={`${id}-invitations`}>可以一起做的小事</h3>
          <span>不报名，也可以先看看</span>
        </div>
        <div className="sexplore-filters" aria-label="按结伴主题筛选">
          {themes.map(theme => (
            <button
              type="button"
              key={theme.topic}
              aria-pressed={topic === theme.topic}
              className={topic === theme.topic ? "sexplore-active" : ""}
              onClick={() => setTopic(theme.topic)}
            >
              {theme.icon !== "all" && (
                <TopicIcon name={theme.icon} size={14} />
              )}
              {theme.label}
            </button>
          ))}
        </div>
        <p className="sexplore-caption" aria-live="polite">
          {shown.length} 个小邀请 · 示例活动，不依据实时定位推荐
        </p>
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
                  <img
                    src={activity.image}
                    alt={`${themeLabel(activity)}活动场景示意`}
                    loading="lazy"
                  />
                  <span className="sexplore-photo-topic">
                    <TopicIcon name={activity.icon} size={15} />
                    {themeLabel(activity)}
                  </span>
                  <span className="sexplore-photo-note">示意照片</span>
                </button>
                <div className="sexplore-invitation-body">
                  <div className="sexplore-invitation-title">
                    <span className="sexplore-mini-label">
                      {activity.subtitle}
                    </span>
                    {registered && (
                      <span className="sexplore-status">本次已报名</span>
                    )}
                    {ended && (
                      <span className="sexplore-status sexplore-status-muted">
                        已结束
                      </span>
                    )}
                    <h4>{activity.title}</h4>
                  </div>
                  <dl className="sexplore-activity-meta">
                    <div>
                      <dt>
                        <Clock3 size={13} aria-hidden="true" />
                        时间
                      </dt>
                      <dd>
                        {activity.time} · {activity.duration}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <MapPin size={13} aria-hidden="true" />
                        场地
                      </dt>
                      <dd>{activity.place}</dd>
                    </div>
                    <div>
                      <dt>
                        <Users size={13} aria-hidden="true" />
                        参与
                      </dt>
                      <dd>
                        {members} / {activity.capacity} 人
                        <span>
                          {ended ? "本场已结束" : `余 ${remaining} 个名额`}
                        </span>
                      </dd>
                    </div>
                  </dl>
                  {optionalTasks[activity.id] && (
                    <p className="sexplore-shared-task">
                      <TopicIcon name={activity.icon} size={15} />
                      <span>
                        {optionalTasks[activity.id].title}
                        <small>共同小任务 · 可以跳过</small>
                      </span>
                    </p>
                  )}
                  <p className="sexplore-condition">{activity.condition}</p>
                  {host && (
                    <button
                      type="button"
                      className="sexplore-host-link"
                      disabled={disabled}
                      onClick={() => onView(host.id, "person", "nearby")}
                    >
                      <UserRound size={13} aria-hidden="true" />
                      {host.nickname} · 查看公开主办资料
                      <ArrowRight size={12} aria-hidden="true" />
                    </button>
                  )}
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
                            : "参加 · 先核对"}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {publicHosts.length > 0 && (
        <section
          className="sexplore-section sexplore-public-hosts"
          aria-labelledby={`${id}-hosts`}
        >
          <div className="sexplore-heading">
            <h3 id={`${id}-hosts`}>从公开同好开始</h3>
            <span>有共同主题，再靠近一点</span>
          </div>
          <p className="sexplore-section-note">
            这些邀请来自已公开的成人自述；不读取你的私有资料来配对。
          </p>
          {publicHosts.map(card => {
            const activity =
              invitations.find(
                item =>
                  card.activityIds.includes(item.id) &&
                  !state.ended.includes(item.id)
              ) ?? invitations.find(item => card.activityIds.includes(item.id));
            return (
              <article className="sexplore-host-card" key={card.id}>
                <button
                  type="button"
                  className="sexplore-host-overview"
                  disabled={disabled}
                  onClick={() => onView(card.id, "person", "nearby")}
                >
                  <span className="sexplore-host-art">
                    <CarArtwork skin={card.skin} compact />
                  </span>
                  <span className="sexplore-host-copy">
                    <b>
                      {card.nickname}
                      <small>公开同好 · 示例</small>
                    </b>
                    <span>{card.hobbies.slice(0, 3).join(" · ")}</span>
                    <p>{card.bio}</p>
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
                {activity && (
                  <button
                    type="button"
                    className="sexplore-host-invite"
                    disabled={disabled}
                    onClick={() => openActivity(activity)}
                  >
                    <TopicIcon name={activity.icon} size={14} />
                    <span>
                      一起{themeLabel(activity)} · {activity.time}
                    </span>
                    查看邀请 <ArrowRight size={13} aria-hidden="true" />
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}
      {disabled && (
        <p className="sexplore-warning" role="status">
          绑定驾驶状态受限，请安全驻车并主动恢复后再查看或互动。
        </p>
      )}
      <footer className="sexplore-footer">
        所有时间、场地与人数均为演示。参加入口会先打开原活动详情，核对条件并明确确认后才报名；不会自动加好友。
      </footer>
    </div>
  );
}
