import { Car, ArrowUpRight, ShieldCheck } from "lucide-react";
import { getActivity, type DemoState } from "./model";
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
  const activity = getActivity(state, activityId);
  if (!activity || (members && !state.registrations.includes(activityId)))
    return null;
  if (activityId.startsWith("local-")) return null;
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
        <b>{members ? "认识同场的车与主人" : "认识一下主办"}</b>
      </div>
      <div className="card-links-row">
        <button onClick={() => onView(host.id, "car", audience)}>
          <Car size={17} />
          <span>
            看看主办的车与主人<small>从车的主题，到一起做什么</small>
          </span>
          <ArrowUpRight size={15} />
        </button>
      </div>
      {members && (
        <button
          className="card-links-self"
          onClick={() => onView("self", "car", "self")}
        >
          <ShieldCheck size={15} />
          我的合卡
          <ArrowUpRight size={14} />
        </button>
      )}
      {members && <p>看卡片不会自动加好友。</p>}
    </section>
  );
}
