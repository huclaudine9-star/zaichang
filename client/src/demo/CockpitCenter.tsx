import { useState } from "react";
import {
  ArrowRight,
  Check,
  Gift,
  LockKeyhole,
  MessageCircle,
  Radio,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import type { DemoProps } from "./model";
import { canSee } from "./cards";
import { CarArtwork } from "./CardStudio";
import {
  actorName,
  receiverFor,
  receiverOptions,
  requestStatus,
  type NearRequest,
  type Presence,
  type ResourceState,
} from "./nearby";
import "./center.css";

type Props = Pick<DemoProps, "state" | "dispatch" | "notify" | "setPhonePage">;
const presences: Presence[] = [
  "愿意聊车",
  "安静在场",
  "行程紧张，暂不互动",
  "需要普通帮助",
];
const resourceStates: ResourceState[] = [
  "未开放",
  "已登记",
  "设备在位",
  "愿意响应",
  "已确认可取",
  "已确认运送",
];
const kindLabels = { chat: "话题交流", move: "挪车事务", resource: "资源联系" };
export default function CockpitCenter({
  state: s,
  dispatch: d,
  notify,
  setPhonePage,
}: Props) {
  const [tab, setTab] = useState<"status" | "inbox">("status");
  const allowed = canSee(
    s.carVisibility,
    "members",
    s.registrations.includes(s.selected)
  );
  const inbox = s.nearRequests.filter(r => receiverFor(s, r) === s.inboxAs);
  const handoff = (page: "cards" | "nearby" | "help", label: string) => {
    d({ type: "patch", data: { handoff: { to: "phone", page, label } } });
    setPhonePage(page);
    notify("已接续手机 · 仅本地演示");
  };
  const toggle = (
    key:
      | "presencePublic"
      | "locationPublic"
      | "chatOptIn"
      | "toolsOptIn"
      | "resourceOptIn",
    title: string,
    note: string
  ) => (
    <button
      className={"ctr-toggle " + (s[key] ? "is-on" : "")}
      aria-pressed={s[key]}
      onClick={() => d({ type: "patch", data: { [key]: !s[key] } })}
    >
      <span>
        <b>{title}</b>
        <small>{note}</small>
      </span>
      <i>{s[key] && <Check size={12} />}</i>
    </button>
  );
  const progress = (r: NearRequest, status: NearRequest["status"]) => {
    d({ type: "near-progress", id: r.id, status, actor: s.inboxAs });
  };
  return (
    <div className="ctr">
      <div className="ctr-heading">
        <div>
          <span className="cockpit-eyebrow">BE HERE. AT YOUR OWN PACE.</span>
          <h1>回到附近，先从自己开始。</h1>
          <p>本车状态与事项中心 · 只有驻车后才展开</p>
        </div>
        <ShieldCheck size={28} />
      </div>
      <div className="ctr-tabs">
        <button
          className={tab === "status" ? "active" : ""}
          onClick={() => setTab("status")}
        >
          本车此刻
        </button>
        <button
          className={tab === "inbox" ? "active" : ""}
          onClick={() => setTab("inbox")}
        >
          请求处理{" "}
          <span>{inbox.filter(r => r.status === "submitted").length}</span>
        </button>
      </div>
      {tab === "status" ? (
        <div className="ctr-columns">
          <section className="ctr-card ctr-car">
            <div className="ctr-label">
              <b>我的移动小空间</b>
              <span>{allowed ? "本人授权摘要" : "私人"}</span>
            </div>
            {allowed ? (
              <>
                <CarArtwork skin={s.skin} compact />
                <h2>{s.carAlias}</h2>
                <p>{s.carFeatures.slice(0, 3).join(" · ")}</p>
                <small>数字痛车概念，不代表真实改装或车型认证</small>
              </>
            ) : (
              <div className="ctr-private">
                <LockKeyhole size={32} />
                <h2>先留给自己，也很好。</h2>
                <p>中控不显示未授权车卡内容</p>
              </div>
            )}
            <button
              className="ctr-button"
              onClick={() => handoff("cards", "人卡与车卡授权")}
            >
              手机编辑与授权 <Smartphone size={15} />
            </button>
            <div className="ctr-driver">
              <label>
                本次使用人
                <select
                  value={s.driverId}
                  onChange={e =>
                    d({
                      type: "driver",
                      value: e.target.value as "self" | "guest",
                    })
                  }
                >
                  <option value="self">本人</option>
                  <option value="guest">另一驾驶者（演练）</option>
                </select>
              </label>
              <p>
                换人撤回前一人的此刻状态与区位公开；不改变作品和资源持有权。
              </p>
            </div>
            <button
              className="ctr-button"
              onClick={() =>
                d({
                  type: "patch",
                  data: { myCarConfirmed: !s.myCarConfirmed },
                })
              }
            >
              {s.myCarConfirmed
                ? "撤回本次车辆确认"
                : "本人确认这次使用的车 · 模拟"}
            </button>
            <p className="ctr-foot">工具接收人与资源持有人独立于本次驾驶者。</p>
          </section>
          <section className="ctr-card">
            <div className="ctr-label">
              <b>此刻，按自己的节奏</b>
              <span>短时自述</span>
            </div>
            <div className="ctr-presences">
              {presences.map(p => (
                <button
                  key={p}
                  className={s.nearbyPresence === p ? "active" : ""}
                  onClick={() =>
                    d({ type: "patch", data: { nearbyPresence: p } })
                  }
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="ctr-foot">
              “行程紧张”表示暂不互动，不赋予道路优先权。
            </p>
            {toggle("presencePublic", "公开此刻状态", "不自动公开人卡或位置")}
            {toggle(
              "locationPublic",
              "公开本次模拟区位",
              "不等于实时定位或轨迹共享"
            )}
            {toggle("chatOptIn", "接受话题联系请求", "拒绝社交不阻断工具通知")}
            {toggle("toolsOptIn", "接收挪车等工具通知", "不授予车辆控制权")}
            <label className="ctr-select">
              工具通知接收人
              <select
                value={s.toolReceiver}
                onChange={e =>
                  d({
                    type: "patch",
                    data: { toolReceiver: e.target.value as "self" | "guest" },
                  })
                }
              >
                <option value="self">本人</option>
                <option value="guest">另一授权接收人（演练）</option>
              </select>
            </label>
            {toggle(
              "resourceOptIn",
              "开放资源联系入口",
              "设备登记不代表随时可取"
            )}
            <div className="ctr-resource-fields">
              <label>
                资源持有人
                <select
                  value={s.resourceHolder}
                  onChange={e =>
                    d({
                      type: "patch",
                      data: {
                        resourceHolder: e.target.value as "self" | "guest",
                      },
                    })
                  }
                >
                  <option value="self">本人</option>
                  <option value="guest">另一持有人（演练）</option>
                </select>
              </label>
              <label>
                本车AED演练状态
                <select
                  value={s.resourceState}
                  onChange={e =>
                    d({
                      type: "patch",
                      data: { resourceState: e.target.value as ResourceState },
                    })
                  }
                >
                  {resourceStates.map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="ctr-foot ctr-warning">
              仅演练登记与确认，无真实设备、120联动或配送。未核验维护/设备状态，不用于急救。
            </p>
            <button
              className="ctr-button"
              onClick={() => {
                if (
                  !s.discoverable &&
                  (!s.myCarConfirmed ||
                    !s.locationPublic ||
                    s.carVisibility !== "授权公开")
                ) {
                  notify(
                    "先确认本次车辆、区位授权及公开车卡；不会自动替你公开。"
                  );
                  return;
                }
                d({ type: "patch", data: { discoverable: !s.discoverable } });
              }}
            >
              {s.discoverable ? "暂停本次被发现" : "允许本次被发现"}{" "}
              <ArrowRight size={15} />
            </button>
          </section>
        </div>
      ) : (
        <div className="ctr-inbox">
          <div
            className={
              "ctr-actor " + (s.inboxAs === "self" ? "" : "ctr-actor-demo")
            }
          >
            <Users size={20} />
            <div>
              <b>
                {s.inboxAs === "self" ? "本人接收端" : "已切换为示例接收端"}
              </b>
              <p>仅扮演下列接收人，不代表本人有权处理他人的真实事项。</p>
            </div>
            <select
              aria-label="演练接收人"
              value={s.inboxAs}
              onChange={e =>
                d({ type: "patch", data: { inboxAs: e.target.value } })
              }
            >
              {receiverOptions.map(x => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </div>
          <div className="ctr-ledger">
            <Gift size={18} />
            <span>{actorName(s, s.inboxAs)}收到的本地赠点</span>
            <strong>{s.receivedCredits[s.inboxAs] ?? 0}</strong>
            <small>非现金，不购买回应或资源优先级</small>
          </div>
          {inbox.length === 0 ? (
            <div className="ctr-empty">
              <Radio size={30} />
              <h2>没有等待处理的事项</h2>
              <p>
                手机向“不赶路号”提交请求后，选择“阿岚”演练接收与处理。不生成虚假的本人来信。
              </p>
              <button
                className="ctr-button"
                onClick={() => handoff("nearby", "附近车辆")}
              >
                手机看看附近 <Smartphone size={15} />
              </button>
            </div>
          ) : (
            inbox.map(r => (
              <article className="ctr-request" key={r.id}>
                <div className="ctr-label">
                  <b>{kindLabels[r.kind]}</b>
                  <span>{requestStatus[r.status]}</span>
                </div>
                <h3>{r.topic}</h3>
                <p>
                  发送者：{actorName(s, r.sender)} · 接收者：
                  {actorName(s, receiverFor(s, r))}
                </p>
                {r.status === "submitted" && (
                  <div className="ctr-actions">
                    <button
                      className="ctr-button ctr-primary"
                      onClick={() => progress(r, "accepted")}
                    >
                      确认接收
                    </button>
                    <button
                      className="ctr-button"
                      onClick={() => progress(r, "declined")}
                    >
                      暂不接受
                    </button>
                  </div>
                )}
                {r.status === "accepted" && r.kind === "move" && (
                  <button
                    className="ctr-button ctr-primary"
                    onClick={() => progress(r, "handling")}
                  >
                    声明到场处理 · 模拟
                  </button>
                )}
                {r.status === "handling" && (
                  <p className="ctr-foot">
                    正在处理仅为接收人声明，需手机请求者核实通路恢复；不代表车已移动。
                  </p>
                )}
                {r.status === "accepted" && r.kind === "resource" && (
                  <button
                    className="ctr-button ctr-primary"
                    onClick={() => progress(r, "ready")}
                  >
                    模拟核对：设备可取
                  </button>
                )}
                {r.status === "ready" && r.kind === "resource" && (
                  <button
                    className="ctr-button"
                    onClick={() => progress(r, "delivering")}
                  >
                    持有人确认运送 · 模拟
                  </button>
                )}
                {r.status === "accepted" && r.kind === "chat" && (
                  <>
                    <p className="ctr-foot">
                      临时沟通已开放，不成为长期好友。完整沟通留在手机。
                    </p>
                    <button
                      className="ctr-button"
                      onClick={() =>
                        d({
                          type: "near-message",
                          id: r.id,
                          actor: s.inboxAs,
                          text: "可以，先从这个话题聊起。",
                        })
                      }
                    >
                      <MessageCircle size={15} />
                      记录预设回应
                    </button>
                  </>
                )}
                {r.messages.map((m, i) => (
                  <p className="ctr-message" key={i}>
                    {m.author}：{m.text}
                  </p>
                ))}
                <small className="ctr-foot">
                  全部本地模拟，无真实通知、召唤或急救配送。
                </small>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
