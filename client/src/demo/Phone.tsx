import { useState, useEffect, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  Clock3,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Users,
  Heart,
  Music2,
  MessageCircle,
  ShieldCheck,
  X,
  QrCode,
  HandHeart,
  Leaf,
  Compass,
  UserRound,
  Car,
  VolumeX,
  Send,
  CheckCircle2,
  LockKeyhole,
  Settings2,
  BadgeCheck,
  Ticket,
  RotateCcw,
} from "lucide-react";
import {
  activities,
  locked,
  memberCount,
  currentRegistration,
  canJoin,
  preparation,
  optionalTasks,
  type DemoProps,
  type Page,
  type Activity,
} from "./model";
import { Mark, CarVisual, TopicIcon } from "./Visuals";

const tabs: { page: Page; label: string; icon: typeof Compass }[] = [
  { page: "nearby", label: "附近", icon: Compass },
  { page: "together", label: "一起", icon: Users },
  { page: "connections", label: "联系", icon: MessageCircle },
  { page: "cards", label: "我的", icon: UserRound },
];
function Badge({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
export default function Phone({
  state: s,
  dispatch: d,
  notify,
  phonePage: page,
  setPhonePage: go,
}: DemoProps) {
  const [filter, setFilter] = useState("全部");
  const [sheet, setSheet] = useState<
    "join" | "place" | "notice" | "create" | "report" | null
  >(null);
  const [consent, setConsent] = useState(false);
  const [party, setParty] = useState(1);
  const [text, setText] = useState("");
  const [proposal, setProposal] = useState(false);
  const [cardTab, setCardTab] = useState<"person" | "car">("car");
  const [task, setTask] = useState(false);
  const [large, setLarge] = useState(false);
  const [title, setTitle] = useState("一起做一件小事");
  const selected = activities.find(x => x.id === s.selected) || activities[0];
  const a = page === "together" ? currentRegistration(s) || selected : selected;
  const joined = s.registrations.includes(a.id);
  const ended = s.ended.includes(a.id);
  useEffect(() => {
    setSheet(null);
    setConsent(false);
    setParty(1);
    setText("");
  }, [s.vehicle, s.bound, s.resumeNeeded, s.selected]);
  useEffect(() => {
    document.querySelector(".phone-scroll")?.scrollTo({ top: 0 });
    setSheet(null);
    setConsent(false);
  }, [page]);
  const open = (act: Activity) => {
    d({ type: "patch", data: { selected: act.id } });
    go("detail");
  };
  const current = s.registrations
    .map(id => activities.find(x => x.id === id))
    .filter(Boolean) as Activity[];
  const header = (title: string, extra?: ReactNode) => (
    <div className="phone-page-header">
      <button
        aria-label="返回附近"
        className="icon-btn"
        onClick={() => go("nearby")}
      >
        <ArrowLeft size={21} />
      </button>
      <h2>{title}</h2>
      {extra || <span className="header-spacer" />}
    </div>
  );
  const info = (icon: ReactNode, title: string, note: string) => (
    <div className="info-row">
      <span>{icon}</span>
      <div>
        <b>{title}</b>
        <p>{note}</p>
      </div>
    </div>
  );
  const join = () => {
    if (!consent || locked(s, "phone") || s.ended.includes(a.id)) return;
    if (s.registrations.includes(a.id)) {
      setSheet(null);
      return;
    }
    if (!canJoin(s, a.id, a.complex ? party : 1)) {
      notify("人数或活动状态已变化，请重新核对后确认");
      return;
    }
    d({ type: "join", id: a.id, party: a.complex ? party : 1 });
    setSheet(null);
    go("together");
    d({ type: "patch", data: { selected: a.id } });
    notify("已确认演示报名 · 仅本地状态");
  };
  const body = () => {
    if (locked(s, "phone"))
      return (
        <div className="phone-lock">
          <LockKeyhole size={42} />
          <span className="eyebrow">驾驶者会话 · 模拟</span>
          <h2>{s.vehicle === "parked" ? "停稳后，主动继续" : "先专注路上"}</h2>
          <p>社交页面已暂停。你的报名和私有草稿不会丢失。</p>
          {s.vehicle === "parked" ? (
            <button className="primary" onClick={() => d({ type: "resume" })}>
              继续驻车体验
            </button>
          ) : (
            <small>仅演示锁止状态，不识别真实驾驶行为</small>
          )}
        </div>
      );
    if (page === "nearby")
      return (
        <>
          <div className="phone-home-top">
            <Mark small />
            <button
              className="icon-btn"
              aria-label="查看演示通知"
              onClick={() => setSheet("notice")}
            >
              <Bell size={20} />
              <i className="notification-dot" />
            </button>
          </div>
          <button className="place-selector" onClick={() => setSheet("place")}>
            <MapPin size={15} />
            <span>{s.place}</span>
            <ChevronDown size={13} />
            <small>示例场所</small>
          </button>
          <div className="home-intro">
            <div>
              <span className="eyebrow">GOOD TO BE HERE</span>
              <h1>
                附近，
                <br />
                有点好事发生。
              </h1>
            </div>
            <span className="sun-mark" aria-hidden="true">
              ✳
            </span>
          </div>
          <button className="intent-banner" onClick={() => go("intent")}>
            <span className="intent-orb">
              <Sparkles size={20} />
            </span>
            <span>
              <b>这会儿，想做点什么？</b>
              <small>从一件小事开始，不急着认识谁</small>
            </span>
            <ArrowUpRight size={21} />
          </button>
          <div className="section-title">
            <h2>
              一些小邀请<span> / SMALL PLANS</span>
            </h2>
            <button className="text-button" onClick={() => setSheet("create")}>
              <Plus size={16} />
              发起
            </button>
          </div>
          <div className="filters">
            {["全部", "音乐", "旅行", "狗狗", "亲子", "露营"].map(t => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={filter === t ? "active" : ""}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="activity-list">
            {activities
              .filter(
                x =>
                  (filter === "全部" || filter === x.topic) &&
                  x.place.startsWith(s.place)
              )
              .map((act, i) => (
                <button
                  className="activity-ticket"
                  onClick={() => open(act)}
                  key={act.id}
                >
                  <div className="activity-image">
                    <img
                      src={act.image}
                      alt={`${act.topic}活动摄影示意，非真实场所`}
                    />
                    <span className="photo-label">摄影示意</span>
                    <span className="image-topic">
                      <TopicIcon name={act.icon} size={13} />
                      {act.subtitle}
                    </span>
                  </div>
                  <div className="activity-copy">
                    <div className="activity-meta">
                      <span>
                        {act.time} · {act.duration}
                      </span>
                      <ArrowUpRight size={17} />
                    </div>
                    <h3>{act.title}</h3>
                    <div className="ticket-bottom">
                      <span className="avatar-stack">
                        <i>岚</i>
                        <i>北</i>
                        <i>屿</i>
                      </span>
                      <span>
                        {memberCount(s, act)}/{act.capacity} 人 · 欢迎新朋友
                      </span>
                      <span className="soft-tag">可安静参加</span>
                    </div>
                  </div>
                </button>
              ))}
            {!activities.some(
              x =>
                (filter === "全部" || filter === x.topic) &&
                x.place.startsWith(s.place)
            ) && (
              <div className="empty-state">
                <Leaf size={28} />
                <h3>这会儿，没有合适的活动</h3>
                <p>不用勉强成队，可以换个主题或自己做一件小事。</p>
                <button className="secondary" onClick={() => setFilter("全部")}>
                  看看其他邀请
                </button>
              </div>
            )}
          </div>
          <div className="utility-strip">
            <button onClick={() => go("tools")}>
              <QrCode size={21} />
              <b>挪车小工具</b>
              <ArrowUpRight size={15} />
            </button>
            <button onClick={() => go("help")}>
              <HandHeart size={21} />
              <b>附近互助</b>
              <ArrowUpRight size={15} />
            </button>
          </div>
          <p className="privacy-note">
            <ShieldCheck size={12} />
            你正在浏览，没有公开本人在场
          </p>
        </>
      );
    if (page === "intent")
      return (
        <>
          {header("此刻的想法")}
          <div className="page-intro">
            <span className="eyebrow">A LITTLE POSSIBILITY</span>
            <h1>
              不必想好话题。
              <br />
              先选一件小事。
            </h1>
            <p>只用于这一次，不给你贴标签。</p>
          </div>
          <section className="form-section">
            <h3>我想试试</h3>
            <div className="topic-grid">
              {["音乐", "旅行", "狗狗", "亲子", "露营"].map((t, i) => (
                <button
                  className={s.intentTopic === t ? "selected" : ""}
                  onClick={() => {
                    d({ type: "patch", data: { intentTopic: t } });
                    setProposal(false);
                  }}
                  key={t}
                >
                  <TopicIcon
                    name={["music", "map", "dog", "leaf", "tent"][i]}
                  />
                  {t}
                </button>
              ))}
            </div>
            <h3>大概多久</h3>
            <div className="choice-row">
              {["30 分钟", "45 分钟", "60 分钟"].map(t => (
                <button
                  className={s.duration === t ? "selected" : ""}
                  key={t}
                  onClick={() => d({ type: "patch", data: { duration: t } })}
                >
                  {t}
                </button>
              ))}
            </div>
            <h3>以自己的节奏</h3>
            <div className="mode-list">
              {["看看就好", "安静参加", "愿意聊聊"].map((t, i) => (
                <button
                  className={s.mode === t ? "selected" : ""}
                  key={t}
                  onClick={() =>
                    d({ type: "patch", data: { mode: t as typeof s.mode } })
                  }
                >
                  <span>
                    {
                      [
                        <Compass size={18} />,
                        <VolumeX size={18} />,
                        <MessageCircle size={18} />,
                      ][i]
                    }
                  </span>
                  <div>
                    <b>{t}</b>
                    <small>
                      {
                        [
                          "先看看，不接受活动邀请",
                          "可以不自我介绍，也不必发言",
                          "有共同事情，聊两句也不错",
                        ][i]
                      }
                    </small>
                  </div>
                  {s.mode === t && <Check size={17} />}
                </button>
              ))}
            </div>
          </section>
          <button className="primary wide" onClick={() => setProposal(true)}>
            <Sparkles size={17} />
            给我一个小提案
          </button>
          {proposal && (
            <div className="proposal-card">
              <span className="eyebrow">规则示例 · 非实时 AI</span>
              <h3>{activities.find(x => x.topic === s.intentTopic)?.title}</h3>
              <p>
                共同主题是{s.intentTopic}，可以按「{s.mode}
                」参与。条件与名额仍需在详情核对。
              </p>
              <p>
                示例场所：
                {activities.find(x => x.topic === s.intentTopic)?.place}
                ，不根据实际定位推荐。
              </p>
              {s.intentTopic === "旅行" && (
                <p className="warning">无障碍条件待核实，不视为满足硬需求。</p>
              )}
              <button
                className="text-button"
                onClick={() =>
                  open(activities.find(x => x.topic === s.intentTopic) || a)
                }
              >
                核对详情 <ArrowRight size={16} />
              </button>
            </div>
          )}
        </>
      );
    if (page === "detail")
      return (
        <>
          {header(
            "一个小邀请",
            <button
              className="icon-btn"
              aria-label="举报演示"
              onClick={() => setSheet("report")}
            >
              <ShieldCheck size={18} />
            </button>
          )}
          <div className="detail-photo">
            <img src={a.image} alt="活动摄影示意" />
            <span className="photo-label">示意照片 · 非真实场所</span>
            <span className="detail-stamp">
              <TopicIcon name={a.icon} size={23} />
              <b>{a.topic}</b>
            </span>
          </div>
          <div className="detail-title">
            <Badge>{a.subtitle}</Badge>
            <h1>{a.title}</h1>
            <p>做点共同的小事，让相遇自然发生。</p>
          </div>
          <div className="host-row">
            <span className="avatar">岚</span>
            <div>
              <b>
                {a.host} <small>· 主办示例</small>
              </b>
              <p>欢迎新人，随时可以退出。</p>
            </div>
            <Badge>
              {memberCount(s, a)} / {a.capacity} 人
            </Badge>
          </div>
          <div className="detail-info">
            {info(<Clock3 size={19} />, a.time, `${a.duration} · 免费组织`)}
            {info(
              <MapPin size={19} />,
              a.place,
              "公共集合点 · 地点和条件均为演示"
            )}
            {info(
              <VolumeX size={19} />,
              "不用自我介绍，也可以安静参加",
              a.condition
            )}
          </div>
          <div className="yellow-note">
            <Leaf size={19} />
            <p>
              参加不是承诺交朋友。
              <br />
              到这里就好，也是完整的体验。
            </p>
          </div>
          <button
            className="secondary wide"
            onClick={() => {
              d({
                type: "patch",
                data: {
                  handoff: {
                    to: "cockpit",
                    page: "detail",
                    activityId: a.id,
                    label: a.title,
                  },
                },
              });
              notify("已放入中控待办 · 还没有开始导航");
            }}
          >
            <Car size={17} />
            发送到车内待办
          </button>
          {joined ? (
            <div className="action-pair">
              <button
                className="secondary"
                onClick={() => {
                  d({ type: "leave", id: a.id });
                  notify("已取消演示报名，停止本场群访问");
                }}
              >
                取消报名
              </button>
              <button className="primary" onClick={() => go("together")}>
                进入一起 <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <button
              className="primary wide"
              onClick={() => {
                setConsent(false);
                setParty(1);
                setSheet("join");
              }}
            >
              按我的节奏参加 <ArrowRight size={17} />
            </button>
          )}
        </>
      );
    if (page === "together")
      return (
        <>
          {header("一起做点小事")}
          <div className="page-intro">
            <span className="eyebrow">SIDE BY SIDE</span>
            <h1>
              不用热场，
              <br />
              也能一起。
            </h1>
          </div>
          {current.length === 0 ? (
            <div className="empty-state">
              <Ticket size={32} />
              <h3>你的下一次相遇，还没开始</h3>
              <p>找到喜欢的小邀请，按自己的节奏参加。</p>
              <button className="primary" onClick={() => go("nearby")}>
                看看附近
              </button>
            </div>
          ) : (
            <>
              <div className="my-activity-switch">
                {current.map(act => (
                  <button
                    key={act.id}
                    className={a.id === act.id ? "active" : ""}
                    onClick={() =>
                      d({ type: "patch", data: { selected: act.id } })
                    }
                  >
                    {act.topic}
                  </button>
                ))}
              </div>
              <div className="together-ticket">
                <span className="eyebrow">
                  {ended ? "活动已结束 · 演示" : "演示报名已确认"}
                </span>
                <h2>{a.title}</h2>
                <p>
                  <MapPin size={13} />
                  {a.place}
                </p>
                <Badge>{s.mode}</Badge>
              </div>
              <div className="section-title">
                <h2>我的准备</h2>
                <span>可跳过</span>
              </div>
              {preparation.map(({ label: t, key: k }) => (
                <button
                  className="task-row"
                  key={k}
                  disabled={ended}
                  onClick={() => d({ type: "prepare", key: `${a.id}:${k}` })}
                >
                  <span
                    className={
                      s.prepared.includes(`${a.id}:${k}`)
                        ? "checkbox checked"
                        : "checkbox"
                    }
                  >
                    {s.prepared.includes(`${a.id}:${k}`) && <Check size={14} />}
                  </span>
                  <span>{t}</span>
                  <small>本人准备项</small>
                </button>
              ))}
              <div className="song-card">
                <Music2 size={24} />
                <div>
                  <b>
                    {s.prepared.includes(`${a.id}:optional`)
                      ? optionalTasks[a.id].done
                      : optionalTasks[a.id].title}
                  </b>
                  <p>{optionalTasks[a.id].note}</p>
                </div>
                <button
                  aria-label="切换可跳过的示例共同任务"
                  disabled={ended}
                  onClick={() =>
                    d({ type: "prepare", key: `${a.id}:optional` })
                  }
                >
                  {s.prepared.includes(`${a.id}:optional`) ? (
                    <Check size={18} />
                  ) : (
                    <Plus size={18} />
                  )}
                </button>
              </div>
              <div className="section-title">
                <h2>本场小群</h2>
                <span>文字示例</span>
              </div>
              <div className="chat-log">
                {s.messages
                  .filter(m => m.activityId === a.id)
                  .map((m, i) => (
                    <div
                      className={
                        "chat-message " + (m.author === "我" ? "mine" : "")
                      }
                      key={i}
                    >
                      <small>{m.author}</small>
                      <p>{m.text}</p>
                    </div>
                  ))}
              </div>
              {!ended && (
                <form
                  className="chat-form"
                  onSubmit={e => {
                    e.preventDefault();
                    if (text.trim()) {
                      d({
                        type: "patch",
                        data: {
                          messages: [
                            ...s.messages,
                            {
                              activityId: a.id,
                              author: "我",
                              text: text.trim(),
                            },
                          ],
                        },
                      });
                      setText("");
                    }
                  }}
                >
                  <input
                    aria-label="群消息演示"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="说两句，或者保持安静"
                    maxLength={120}
                  />
                  <button type="submit" aria-label="发送本地示例">
                    <Send size={17} />
                  </button>
                </form>
              )}
              <div className="action-pair">
                <button
                  className="secondary"
                  onClick={() => {
                    d({ type: "leave", id: a.id });
                    notify("已退出本场，停止新的群访问");
                  }}
                >
                  退出本场
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    d({
                      type: "patch",
                      data: {
                        selected: a.id,
                        ended: [...new Set([...s.ended, a.id])],
                      },
                    });
                    go("connections");
                  }}
                >
                  {ended ? "结束后的选择" : "模拟活动结束"}
                </button>
              </div>
              <p className="privacy-note">退出不扣共同成果，不需要说明理由。</p>
            </>
          )}
        </>
      );
    if (page === "connections")
      return (
        <>
          {header("联系，慢一点也好")}
          <div className="connection-art">
            <span className="paper-circle">屿</span>
            <span className="connection-dash" />
            <span className="paper-circle yellow">岚</span>
            <i>HELLO, AGAIN.</i>
          </div>
          <div className="page-intro">
            <span className="eyebrow">AFTER A LITTLE MOMENT</span>
            <h1>
              今天很好。
              <br />
              下次，由你决定。
            </h1>
            <p>
              {s.ended.length
                ? "共同活动已结束（演示）"
                : "这是活动结束后的选择样式。"}
            </p>
          </div>
          <button
            className="connection-choice"
            onClick={() => {
              notify("到这里就好，不会发起任何联系");
              go("nearby");
            }}
          >
            <Leaf size={24} />
            <div>
              <h3>到这里就好</h3>
              <p>保留今天，不必留下联系方式。</p>
            </div>
            <ArrowUpRight size={18} />
          </button>
          <button
            className="connection-choice"
            onClick={() => {
              d({ type: "patch", data: { reinvite: !s.reinvite } });
              notify(
                s.reinvite
                  ? "已撤回同类邀请许可"
                  : `已记录示例许可：${a.host} / ${a.topic} / 30天`
              );
            }}
          >
            <Ticket size={24} />
            <div>
              <h3>
                {s.reinvite ? "已允许同类再次邀请" : "这样的活动，可以再邀我"}
              </h3>
              <p>
                仅{a.host} · {a.topic}主题 · 30 天，可撤回。
              </p>
            </div>
            {s.reinvite ? <Check size={18} /> : <ArrowUpRight size={18} />}
          </button>
          <button
            className="connection-choice blue"
            onClick={() => {
              d({ type: "patch", data: { contact: "pending" } });
              notify("联系申请已记录，等待对方明确同意");
            }}
          >
            <MessageCircle size={24} />
            <div>
              <h3>{s.contact === "pending" ? "待对方同意" : "想保持联系"}</h3>
              <p>双方明确同意后才成为联系人。</p>
            </div>
            {s.contact === "pending" ? (
              <Clock3 size={18} />
            ) : (
              <ArrowUpRight size={18} />
            )}
          </button>
          <p className="privacy-note">报名、点赞和歌卡都不会自动加好友。</p>
        </>
      );
    if (page === "cards")
      return (
        <>
          {header(
            "我与我的车",
            <button
              className="icon-btn"
              aria-label="切换简洁大字模式"
              aria-pressed={large}
              onClick={() => setLarge(!large)}
            >
              <Settings2 size={18} />
            </button>
          )}
          <div className="card-tab">
            {(["person", "car"] as const).map(t => (
              <button
                key={t}
                className={cardTab === t ? "active" : ""}
                onClick={() => setCardTab(t)}
              >
                {t === "person" ? "人卡" : "车卡"}
              </button>
            ))}
          </div>
          {cardTab === "car" ? (
            <>
              <div className="car-pass">
                <span className="eyebrow">MY LITTLE MOVING SPACE</span>
                <h2>{s.nickname}的移动客厅</h2>
                <CarVisual skin={s.skin} />
                <div>
                  <span>二维皮肤 / {s.skin}</span>
                  <Badge>不控制实体车身</Badge>
                </div>
              </div>
              <div className="section-title">
                <h2>给它一点性格</h2>
                <span>二维模板</span>
              </div>
              <div className="skin-choices">
                {["海岸线", "落日信号", "青草地"].map((t, i) => (
                  <button
                    onClick={() => d({ type: "patch", data: { skin: t } })}
                    className={s.skin === t ? "active" : ""}
                    key={t}
                  >
                    <span
                      style={{
                        background: ["#315ACB", "#D98A65", "#829C66"][i],
                      }}
                    />
                    {t}
                  </button>
                ))}
              </div>
              <label className="field-label">
                车卡可见范围
                <select
                  value={s.carVisibility}
                  onChange={e =>
                    d({
                      type: "patch",
                      data: { carVisibility: e.target.value },
                    })
                  }
                >
                  {["仅自己", "本次活动成员", "授权公开"].map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              <div className="person-pass">
                <span className="avatar giant">屿</span>
                <span className="eyebrow">A PERSON, NOT A LABEL</span>
                <h1>{s.nickname}</h1>
                <p>{s.bio}</p>
                <div>
                  <Badge>旅行</Badge>
                  <Badge>音乐</Badge>
                  <Badge>慢慢来</Badge>
                </div>
              </div>
              <label className="field-label">
                昵称
                <input
                  value={s.nickname}
                  maxLength={12}
                  onChange={e =>
                    d({ type: "patch", data: { nickname: e.target.value } })
                  }
                />
              </label>
              <label className="field-label">
                自述
                <textarea
                  value={s.bio}
                  maxLength={100}
                  onChange={e =>
                    d({ type: "patch", data: { bio: e.target.value } })
                  }
                />
              </label>
              <label className="field-label">
                人卡可见范围
                <select
                  value={s.profileVisibility}
                  onChange={e =>
                    d({
                      type: "patch",
                      data: { profileVisibility: e.target.value },
                    })
                  }
                >
                  {["仅自己", "本次活动成员", "授权公开"].map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          <p className="privacy-note">人卡与车卡分别授权，不公开车牌或在场。</p>
          <div className="settings-links">
            <button onClick={() => go("credits")}>
              <Heart size={18} />
              <span>credits 与小装饰</span>
              <b>{s.credits}</b>
              <ArrowRight size={15} />
            </button>
            <button onClick={() => go("tools")}>
              <QrCode size={18} />
              <span>挪车二维码</span>
              <ArrowRight size={15} />
            </button>
            <button
              onClick={() =>
                d({ type: "patch", data: { discoverable: !s.discoverable } })
              }
            >
              <ShieldCheck size={18} />
              <span>{s.discoverable ? "暂停被发现" : "允许本次被发现"}</span>
              <span className={"mini-toggle " + (s.discoverable ? "on" : "")} />
            </button>
          </div>
        </>
      );
    if (page === "credits")
      return (
        <>
          {header("一些小小的感谢")}
          <div className="credits-hero">
            <span className="eyebrow">KINDNESS, NOT A SCORE</span>
            <h1>
              {s.credits}
              <small> credits</small>
            </h1>
            <p>示例余额 · 不可提现、不购买联系权</p>
            <Heart size={55} />
          </div>
          <div className="section-title">
            <h2>让车卡多一点自己</h2>
            <span>数字装饰</span>
          </div>
          <div className="reward-card">
            <span className="reward-sun">✳</span>
            <div>
              <h3>好天气徽章</h3>
              <p>不稀缺的小装饰，只表达喜欢。</p>
            </div>
            <button
              className="primary"
              disabled={s.redeemed}
              onClick={() => {
                d({ type: "redeem" });
                notify("已兑换演示数字装饰 · 仅扣一次");
              }}
            >
              {s.redeemed ? "已拥有" : "3 credits"}
            </button>
          </div>
          <div className="section-title">
            <h2>示例流水</h2>
          </div>
          <div className="ledger-row">
            <Heart size={18} />
            <div>
              <b>一起做过小事的感谢</b>
              <small>示例历史记录 · 不是实时结算</small>
            </div>
            <b>+ 8</b>
          </div>
          {s.redeemed && (
            <div className="ledger-row">
              <Ticket size={18} />
              <div>
                <b>好天气徽章</b>
                <small>本次演示兑换</small>
              </div>
              <b>− 3</b>
            </div>
          )}
          <div className="yellow-note">
            <ShieldCheck size={20} />
            <p>
              正式规则：同一已结束活动双方自愿感谢；用户对滚动30天一次，双方各1点、每日最多5点。本页仅展示，不模拟奖励安全评分。
            </p>
          </div>
        </>
      );
    if (page === "tools")
      return (
        <>
          {header("挪车，不必加好友")}
          <div className="page-intro">
            <span className="eyebrow">A SMALL USEFUL THING</span>
            <h1>
              有事轻轻提醒。
              <br />
              不必交换号码。
            </h1>
            <p>访客 → 接收人处理的显示演示</p>
          </div>
          <div className="qr-demo">
            <QrCode size={92} strokeWidth={1} />
            <span>图标示意 · 非可扫描凭证</span>
          </div>
          <div className="tool-status">
            <ShieldCheck size={18} />
            <p>示例接收授权已接受 · 不展示电话号码</p>
          </div>
          <div className="qr-steps">
            {["系统受理", "本人确认", "声明处理"].map((t, i) => (
              <div
                className={
                  ["accepted", "acknowledged", "handled", "closed"].indexOf(
                    s.qr
                  ) >= i
                    ? "done"
                    : ""
                }
                key={t}
              >
                <span>{i + 1}</span>
                <small>{t}</small>
              </div>
            ))}
          </div>
          <button
            className="primary wide"
            disabled={s.qr !== "idle" && s.qr !== "closed"}
            onClick={() => {
              d({ type: "patch", data: { qr: "accepted" } });
              notify("访客事务已受理（本地），没有发送真实通知");
            }}
          >
            <QrCode size={17} />
            模拟访客：车辆被挡
          </button>
          {s.qr === "accepted" && (
            <button
              className="secondary wide"
              onClick={() => d({ type: "patch", data: { qr: "acknowledged" } })}
            >
              模拟接收人：已收到
            </button>
          )}
          {s.qr === "acknowledged" && (
            <button
              className="secondary wide"
              onClick={() => d({ type: "patch", data: { qr: "handled" } })}
            >
              声明已处理
            </button>
          )}
          {s.qr === "handled" && (
            <button
              className="secondary wide"
              onClick={() => d({ type: "patch", data: { qr: "closed" } })}
            >
              扫码者确认解决并关闭
            </button>
          )}
          <p className="privacy-note">
            状态：
            {
              {
                idle: "未创建",
                accepted: "系统已受理；送达未知",
                acknowledged: "接收人明确确认",
                handled: "接收人声明已处理，尚未确认解决",
                closed: "事务已关闭",
              }[s.qr]
            }
            。系统受理不代表本人已收到。
          </p>
        </>
      );
    if (page === "help")
      return (
        <>
          {header("附近互助")}
          <div className="help-intro">
            <HandHeart size={30} />
            <h1>
              需要时，
              <br />
              入口就在这里。
            </h1>
            <p>无需好友、积分或安装完整 App。</p>
          </div>
          <div className="resource-warning">
            <ShieldCheck size={19} />
            <b>演示资料 · 不用于真实急救</b>
            <p>没有接入实时资源或 120 调度。</p>
          </div>
          <div className="resource-card">
            <span className="resource-cross">+</span>
            <div>
              <Badge>公共固定 AED · 演示</Badge>
              <h3>游客服务中心 · 一层大厅</h3>
              <p>具体入口、开放时段、管理方与核对时间的展示样式。</p>
              <small>来源：合成示例　/　可及性：未知</small>
            </div>
          </div>
          <div className="resource-card">
            <Car size={26} />
            <div>
              <Badge>本人车载设备</Badge>
              <h3>登记与维护样式</h3>
              <p>仅演练，真实对外请求和交付默认关闭。</p>
            </div>
          </div>
          <button
            className="primary wide"
            onClick={() => notify("系统拨号入口样式演示，不拨打真实电话")}
          >
            120 系统拨号入口样式
          </button>
          <p className="privacy-note">
            实际紧急情况请直接联系当地急救服务，不等待本 Demo。
          </p>
        </>
      );
  };
  return (
    <div className={`phone-device ${large ? "large-text" : ""}`}>
      <div className="phone-status">
        <b>15:42</b>
        <span className="phone-island" />
        <span className="status-signal">
          ▮▮▮ <span>▰</span>
        </span>
      </div>
      <div className="phone-scroll">{body()}</div>
      {!locked(s, "phone") && (
        <nav className="phone-nav" aria-label="手机主要导航">
          {tabs.map(({ page: p, label, icon: Icon }) => (
            <button
              key={p}
              onClick={() => go(p)}
              className={
                page === p ||
                (p === "cards" && ["credits", "tools", "help"].includes(page))
                  ? "active"
                  : ""
              }
            >
              <Icon size={22} strokeWidth={1.7} />
              <span>{label}</span>
              {p === "nearby" && page === "nearby" && <i />}
            </button>
          ))}
        </nav>
      )}
      <div className="phone-home-indicator" />
      {sheet && !locked(s, "phone") && (
        <div className="sheet-overlay" onClick={() => setSheet(null)}>
          <div
            className="phone-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="演示操作确认"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="sheet-close icon-btn"
              aria-label="关闭"
              onClick={() => setSheet(null)}
            >
              <X size={20} />
            </button>
            {sheet === "join" && (
              <>
                <span className="eyebrow">YOUR CHOICE</span>
                <h2>确认这一次参与</h2>
                <p>
                  {a.title} · {s.mode}
                </p>
                {a.complex && (
                  <label className="field-label">
                    同行总人数（含儿童）
                    <input
                      type="number"
                      min={1}
                      max={a.capacity - a.members}
                      value={party}
                      onChange={e =>
                        setParty(
                          Math.max(
                            1,
                            Math.min(
                              a.capacity - a.members,
                              Math.floor(Number(e.target.value) || 1)
                            )
                          )
                        )
                      }
                    />
                  </label>
                )}
                <label className="consent-check">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={e => setConsent(e.target.checked)}
                  />
                  <span>
                    确认本场条件与资料范围：昵称和参加方式仅提供给本场成员，确认后进入本场演示群。可随时退出。
                  </span>
                </label>
                <button
                  className="primary wide"
                  disabled={!consent}
                  onClick={join}
                >
                  确认演示报名{a.complex ? ` · ${party}人` : ""}
                </button>
              </>
            )}
            {sheet === "place" && (
              <>
                <span className="eyebrow">PICK A PLACE</span>
                <h2>你想看看哪里？</h2>
                {["湖畔公园", "城市驿站"].map(p => (
                  <button
                    className="place-option"
                    key={p}
                    onClick={() => {
                      d({ type: "patch", data: { place: p } });
                      setSheet(null);
                    }}
                  >
                    <MapPin size={20} />
                    <div>
                      <b>{p}</b>
                      <p>演示场所 · 主动选择，不采集定位</p>
                    </div>
                    {s.place === p && <Check size={18} />}
                  </button>
                ))}
              </>
            )}
            {sheet === "notice" && (
              <>
                <h2>没有催你回应的消息</h2>
                <p>这里展示待办，不设置陌生人已读追踪。</p>
                {s.handoff?.to === "phone" && (
                  <button
                    className="secondary wide"
                    onClick={() => {
                      if (s.handoff?.activityId)
                        d({
                          type: "patch",
                          data: { selected: s.handoff.activityId },
                        });
                      go(s.handoff!.page);
                      setSheet(null);
                    }}
                  >
                    打开同账号接续待办
                  </button>
                )}
                <div className="yellow-note">
                  所有人物、活动与通知均为演示。
                </div>
              </>
            )}
            {sheet === "create" && (
              <>
                <span className="eyebrow">ONE SHARED TEMPLATE</span>
                <h2>发起一件小事</h2>
                <p>音乐、旅行和携宠复用活动模板。</p>
                <label className="field-label">
                  活动标题
                  <input
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    maxLength={30}
                  />
                </label>
                <label className="field-label">
                  主题
                  <select
                    value={s.intentTopic}
                    onChange={e =>
                      d({
                        type: "patch",
                        data: { intentTopic: e.target.value },
                      })
                    }
                  >
                    {["音乐", "旅行", "狗狗", "亲子", "露营"].map(t => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="primary wide"
                  onClick={() => {
                    notify(
                      `草稿「${title}」仅作本地表单演示，未公开发布或发送邀请`
                    );
                    setSheet(null);
                  }}
                >
                  保存演示草稿
                </button>
                <p className="privacy-note">
                  显示 Demo 不模拟审核通过或真实发布。
                </p>
              </>
            )}
            {sheet === "report" && (
              <>
                <h2>举报与撤回入口样式</h2>
                <p>
                  本 Demo
                  不连接运营队列，不提交真实举报。正式服务需有实际承接人。
                </p>
                <button
                  className="secondary wide"
                  onClick={() => setSheet(null)}
                >
                  返回活动
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
