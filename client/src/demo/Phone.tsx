import { useState, useEffect, useRef, type ReactNode } from "react";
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
  allActivities,
  getOptionalTask,
  locked,
  memberCount,
  currentRegistration,
  canJoin,
  getCardReturnTarget,
  primaryPage,
  secondaryBackPage,
  preparation,
  optionalTasks,
  type DemoProps,
  type Page,
  type Activity,
} from "./model";
import { Mark, TopicIcon } from "./Visuals";
import CardStudio, { CardViewer } from "./CardStudio";
import { AEDPanel } from "./NearbyParking";
import NearbyHelp from "./NearbyHelp";
import ResourceHome from "./ResourceHome";
import TogetherExplore from "./TogetherExplore";
import CultureExplore from "./CultureExplore";
import MoveScanner from "./MoveScanner";
import GroupComposer from "./GroupComposer";
import EncounterDemo from "./EncounterDemo";
import WrapShop, { ActivityServicePanel } from "./WrapShop";
import GratitudeDemo from "./GratitudeDemo";
import ContributionSummary from "./ContributionSummary";
import ThemeToggle from "./ThemeToggle";
import { getSpot } from "./nearby";
import CardLinks from "./CardLinks";
import { type Audience, type CardKind } from "./cards";
import "./card-links.css";

const tabs: { page: Page; label: string; icon: typeof Compass }[] = [
  { page: "nearby", label: "寻求帮助", icon: HandHeart },
  { page: "together", label: "一起出去玩", icon: Users },
  { page: "culture", label: "装扮爱车", icon: Sparkles },
];
const contributionActorByHost: Record<string, string | undefined> = {
  阿岚: "camp-host",
  林林: "family-host",
  小北: "dog-host",
};
function Badge({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
export default function Phone({
  state: s,
  dispatch: d,
  notify,
  phonePage: page,
  setPhonePage: setPage,
}: DemoProps) {
  const returnSources = useRef<Partial<Record<Page, Page>>>({});
  const go = (next: Page) => {
    if (
      next !== page &&
      page !== "cardview" &&
      !["nearby", "together", "culture"].includes(next)
    )
      returnSources.current[next] = page;
    setPage(next);
  };
  const [filter, setFilter] = useState("全部");
  const [sheet, setSheet] = useState<
    "join" | "place" | "notice" | "create" | "report" | null
  >(null);
  const [consent, setConsent] = useState(false);
  const [party, setParty] = useState(1);
  const [text, setText] = useState("");
  const [proposal, setProposal] = useState(false);
  const [large, setLarge] = useState(false);
  const [showMyTogether, setShowMyTogether] = useState(true);
  const [title, setTitle] = useState("一起做一件小事");
  const catalog = allActivities(s);
  const selected = catalog.find(x => x.id === s.selected) || catalog[0];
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
    setShowMyTogether(s.registrations.includes(act.id));
    d({ type: "patch", data: { selected: act.id } });
    go("detail");
  };
  const openCard = (id: string, kind: CardKind, audience: Audience) => {
    d({
      type: "patch",
      data: {
        cardReturn:
          page === "cardview"
            ? s.cardReturn
            : {
                page,
                ...(page === "detail" ||
                (page === "together" && showMyTogether && joined)
                  ? { activityId: a.id }
                  : {}),
              },
        selectedCard: id,
        cardKind: kind,
        cardAudience:
          id !== "self" && audience === "self" ? "nearby" : audience,
        ...(audience === "members" ? { selected: a.id } : {}),
      },
    });
    go("cardview");
  };
  const closeCard = () => {
    const origin = getCardReturnTarget(s);
    // Home may synchronously select another registered activity on page entry.
    // Restore the saved source after that transition, not before it.
    go(origin.page);
    d({
      type: "patch",
      data: {
        cardReturn: null,
        ...(origin.activityId ? { selected: origin.activityId } : {}),
      },
    });
  };
  const current = s.registrations
    .map(id => catalog.find(x => x.id === id))
    .filter(Boolean) as Activity[];
  const header = (title: string, extra?: ReactNode) => {
    const back = secondaryBackPage(page, s, returnSources.current[page]);
    const label = {
      nearby: "寻求帮助",
      together: "一起出去玩",
      culture: "装扮爱车",
    }[primaryPage(back, s)];
    return (
      <div className="phone-page-header">
        <button
          aria-label={`返回${label}`}
          className="icon-btn"
          onClick={() => {
            if (page === "together") setShowMyTogether(false);
            setPage(back);
          }}
        >
          <ArrowLeft size={21} />
        </button>
        <h2>{title}</h2>
        {extra || <span className="header-spacer" />}
      </div>
    );
  };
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
    setShowMyTogether(true);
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
        <ResourceHome
          state={s}
          dispatch={d}
          notify={notify}
          setPhonePage={go}
          onView={openCard}
        />
      );
    if (page === "encounter")
      return (
        <>
          {header("演一次完整相遇")}
          <EncounterDemo
            state={s}
            dispatch={d}
            notify={notify}
            setPhonePage={go}
          />
        </>
      );
    if (page === "culture")
      return (
        <CultureExplore
          state={s}
          dispatch={d}
          notify={notify}
          setPhonePage={go}
          onView={openCard}
        />
      );
    if (page === "shop")
      return (
        <>
          {header("把喜欢的车衣带走")}
          <WrapShop state={s} dispatch={d} notify={notify} setPhonePage={go} />
        </>
      );
    if (page === "gratitude")
      return (
        <>
          {header("一次帮忙，一句谢谢")}
          <GratitudeDemo state={s} dispatch={d} notify={notify} setPhonePage={go} />
        </>
      );
    if (page === "scan")
      return (
        <MoveScanner state={s} dispatch={d} notify={notify} setPhonePage={go} />
      );
    if (page === "create")
      return (
        <GroupComposer
          state={s}
          dispatch={d}
          notify={notify}
          setPhonePage={go}
          onCreated={activity => {
            setShowMyTogether(true);
            d({ type: "patch", data: { selected: activity.id } });
            go("detail");
          }}
        />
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
              <h3>{catalog.find(x => x.topic === s.intentTopic)?.title}</h3>
              <p>
                共同主题是{s.intentTopic}，可以按「{s.mode}
                」参与。条件与名额仍需在详情核对。
              </p>
              <p>
                示例场所：
                {catalog.find(x => x.topic === s.intentTopic)?.place}
                ，不根据实际定位推荐。
              </p>
              {s.intentTopic === "旅行" && (
                <p className="warning">无障碍条件待核实，不视为满足硬需求。</p>
              )}
              <button
                className="text-button"
                onClick={() =>
                  open(catalog.find(x => x.topic === s.intentTopic) || a)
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
            {a.image ? (
              <img src={a.image} alt="活动摄影示意" />
            ) : (
              <div
                className="community-detail-cover"
                style={{ background: a.color }}
              >
                <TopicIcon name={a.icon} size={72} />
                <span>{a.subtitle}</span>
              </div>
            )}
            <span className="photo-label">活动示例 · 场地与名额待确认</span>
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
            <span className="avatar">{Array.from(a.host)[0]}</span>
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
          {contributionActorByHost[a.host] && (
            <ContributionSummary
              state={s}
              actor={contributionActorByHost[a.host]!}
              audience="nearby"
              compact
            />
          )}
          <CardLinks state={s} activityId={a.id} onView={openCard} />
          <div className="detail-info">
            {info(<Clock3 size={19} />, a.time, `${a.duration} · 服务与场地条件见详情`)}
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
          <ActivityServicePanel state={s} dispatch={d} notify={notify} activity={a} />
          {a.id === "thanksgiving" && (
            <button className="secondary wide" onClick={() => go("gratitude")}>
              <Heart size={17} /> 把谢谢写给帮过你的人
            </button>
          )}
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
    if (page === "together" && (current.length === 0 || !showMyTogether))
      return (
        <>
          {current.length > 0 && (
            <button
              className="together-mine-link"
              onClick={() => setShowMyTogether(true)}
            >
              我的活动 · {current.length} <ArrowRight size={14} />
            </button>
          )}
          <TogetherExplore
            state={s}
            dispatch={d}
            notify={notify}
            setPhonePage={go}
            onActivity={open}
            onView={openCard}
            onMyActivities={() => {
              if (current.length) setShowMyTogether(true);
              else
                notify("还没有报名。先在下方找个喜欢的局，或点「我要组局」。");
            }}
          />
        </>
      );
    if (page === "together")
      return (
        <>
          {header(
            "我的活动",
            <button
              className="text-btn"
              onClick={() => setShowMyTogether(false)}
            >
              找搭子
            </button>
          )}
          <div className="page-intro">
            <span className="eyebrow">SIDE BY SIDE</span>
            <h1>
              不用热场，
              <br />
              也能一起。
            </h1>
          </div>
          <div className="my-activity-switch">
            {current.map(act => (
              <button
                key={act.id}
                className={a.id === act.id ? "active" : ""}
                onClick={() => d({ type: "patch", data: { selected: act.id } })}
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
                  ? getOptionalTask(a.id).done
                  : getOptionalTask(a.id).title}
              </b>
              <p>{getOptionalTask(a.id).note}</p>
            </div>
            <button
              aria-label="切换可跳过的示例共同任务"
              disabled={ended}
              onClick={() => d({ type: "prepare", key: `${a.id}:optional` })}
            >
              {s.prepared.includes(`${a.id}:optional`) ? (
                <Check size={18} />
              ) : (
                <Plus size={18} />
              )}
            </button>
          </div>
          <CardLinks state={s} activityId={a.id} members onView={openCard} />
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
            "看看我的车",
            <button
              className="icon-btn"
              aria-label="切换简洁大字模式"
              aria-pressed={large}
              onClick={() => setLarge(!large)}
            >
              <Settings2 size={18} />
            </button>
          )}
          <CardStudio
            state={s}
            dispatch={d}
            notify={notify}
            onShop={themeId => {
              d({ type: "commerce-select", themeId });
              go("shop");
            }}
          />
          <div className="settings-links">
            <button onClick={() => go("credits")}>
              <Heart size={18} />
              <span>credits 与小装饰</span>
              <b>{s.credits}</b>
              <ArrowRight size={15} />
            </button>
            <button onClick={() => go("scan")}>
              <QrCode size={18} />
              <span>扫码联系挪车</span>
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
    if (page === "cardview")
      return (
        <CardViewer
          state={s}
          dispatch={d}
          notify={notify}
          onClose={closeCard}
        />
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
              disabled={s.redeemed || s.credits < 3}
              onClick={() => {
                d({ type: "redeem" });
                notify("已兑换演示数字装饰 · 仅扣一次");
              }}
            >
              {s.redeemed ? "已拥有" : "3 credits"}
            </button>
          </div>
          <div className="section-title">
            <h2>赠礼与兑换流水</h2>
          </div>
          <div className="ledger-row">
            <Heart size={18} />
            <div>
              <b>演示启动额度</b>
              <small>不是助人所得，也不是历史贡献记录</small>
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
          {s.creditGifts.map(gift => (
            <div className="ledger-row" key={gift.id}>
              <Heart size={18} />
              <div>
                <b>
                  赠给{getSpot(s, gift.target)?.card.carAlias || "授权车卡"}
                </b>
                <small>{gift.reason} · 本地已记账</small>
              </div>
              <b>− {gift.amount}</b>
            </div>
          ))}
          <div className="yellow-note">
            <ShieldCheck size={20} />
            <p>
              本轮演示规则：可直接向授权车卡赠送1
              credit，每张卡本次最多一次；从本人余额扣除并记给接收人。点赞不生成积分，不购买回应、联系方式或资源优先级。
              消费订单和贡献经历另行记录，赠礼或兑换不改变助人履历。
            </p>
          </div>
          <button className="secondary wide" onClick={() => go("gratitude")}>
            <Heart size={17} /> 演一次互助后的感谢
          </button>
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
        <NearbyHelp
          state={s}
          dispatch={d}
          notify={notify}
          setPhonePage={go}
          onView={openCard}
        />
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
      {!locked(s, "phone") && (
        <div className="phone-appearance-bar" aria-label="手机外观设置">
          <ThemeToggle variant="phone" />
        </div>
      )}
      <div className="phone-scroll">{body()}</div>
      {!locked(s, "phone") && (
        <nav className="phone-nav" aria-label="手机主要导航">
          {tabs.map(({ page: p, label, icon: Icon }) => (
            <button
              key={p}
              onClick={() => {
                if (p === "together") setShowMyTogether(false);
                go(p);
              }}
              className={primaryPage(page, s) === p ? "active" : ""}
              aria-current={primaryPage(page, s) === p ? "page" : undefined}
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
                {["漕河泾公园", "上海市"].map(p => (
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
