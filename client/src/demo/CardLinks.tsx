import { Car, UserRound, ArrowUpRight, ShieldCheck } from "lucide-react";
import { activities, type DemoState } from "./model";
import { getHostCard, type Audience, type CardKind } from "./cards";

type Props = {
  state: DemoState;
  activityId: string;
  members?: boolean;
  onView: (id: string, kind: CardKind, audience: Audience) => void;
};
export default function CardLinks({
  state,
  activityId,
  members = false,
  onView,
}: Props) {
  const activity = activities.find(a => a.id === activityId);
  if (!activity || (members && !state.registrations.includes(activityId)))
    return null;
  const host = getHostCard(activityId);
  const audience: Audience = state.registrations.includes(activityId)
    ? "members"
    : "nearby";
  return (
    <section
      className="card-links"
      aria-label={members ? "本场成员卡片" : "主办卡片入口"}
    >
      <div className="card-links-title">
        <b>{members ? "本场成员卡片" : "先看看，主办怎么介绍自己"}</b>
        <span>按授权显示</span>
      </div>
      <div className="card-links-row">
        <button onClick={() => onView(host.id, "person", audience)}>
          <UserRound size={17} />
          <span>
            {activity.host}的人卡
            <small>
              {members ? "共同活动中的自我介绍" : "公开部分，或本场授权后查看"}
            </small>
          </span>
          <ArrowUpRight size={15} />
        </button>
        <button onClick={() => onView(host.id, "car", audience)}>
          <Car size={17} />
          <span>
            看看主办的车卡<small>从主题与出行话题开始</small>
          </span>
          <ArrowUpRight size={15} />
        </button>
      </div>
      {members && (
        <button
          className="card-links-self"
          onClick={() => onView("self", "person", "self")}
        >
          <ShieldCheck size={15} />
          我的人卡 · 本人视角
          <ArrowUpRight size={14} />
        </button>
      )}
      {members && <p>看卡片不等于加好友。你的私有内容不会因此对成员公开。</p>}
    </section>
  );
}
