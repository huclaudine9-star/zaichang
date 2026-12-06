import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Gift,
  HeartHandshake,
  MessageCircle,
  Pencil,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { locked, type DemoProps, type DemoState } from "./model";
import { CarArtwork } from "./CardStudio";
import {
  digitalStickers,
  equipmentOptions,
  getDigitalSticker,
  stickerCategories,
  type StickerCategory,
} from "./stickers";
import {
  actorName,
  assistanceLabels,
  getResourceAvailability,
  receiverFor,
  receiverOptions,
  requestStatusLabel,
  type NearRequest,
  type Presence,
  type ResourceState,
} from "./nearby";
import WrapGallery from "./WrapGallery";
import "./center.css";

type Props = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  initialTab?: CenterTab;
  hideTabs?: boolean;
};
export type CenterTab = "car" | "status" | "inbox" | "help";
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
const parseEquipment = (text: string) =>
  [
    ...new Set(
      text
        .split(/[,，、\n]/)
        .map(x => x.trim())
        .filter(Boolean)
    ),
  ].slice(0, 12);

export default function CockpitCenter({
  state: s,
  dispatch: d,
  notify,
  setPhonePage,
  initialTab = "car",
  hideTabs = false,
}: Props) {
  const [tab, setTab] = useState<CenterTab>(initialTab);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [editor, setEditor] = useState<"sticker" | "equipment" | null>(null);
  const [stickerDraft, setStickerDraft] = useState(s.drivingSticker);
  const [category, setCategory] = useState<StickerCategory>(
    getDigitalSticker(s.drivingSticker).category
  );
  const [equipmentDraft, setEquipmentDraft] = useState(s.equipment.join("，"));
  const editorRef = useRef<HTMLElement>(null);
  const isLocked = locked(s, "cockpit");
  const sticker = getDigitalSticker(s.drivingSticker);
  const draftEquipment = parseEquipment(equipmentDraft);
  const inbox = s.nearRequests.filter(r => receiverFor(s, r) === s.inboxAs);
  const pendingCount = inbox.filter(r => r.status === "submitted").length;

  useEffect(() => setStickerDraft(s.drivingSticker), [s.drivingSticker]);
  useEffect(() => setEquipmentDraft(s.equipment.join("，")), [s.equipment]);
  useEffect(() => {
    if (isLocked) {
      setEditor(null);
      setGalleryOpen(false);
    }
  }, [isLocked]);
  useEffect(() => {
    if (editor)
      editorRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [editor]);

  const patch = (data: Partial<DemoState>) => {
    if (isLocked) return;
    d({ type: "patch", data });
  };
  const handoff = (page: "cards" | "nearby" | "help", label: string) => {
    if (isLocked) return;
    patch({ handoff: { to: "phone", page, label } });
    setPhonePage(page);
    notify("已接续手机 · 仅本地演示");
  };
  const openEditor = (next: "sticker" | "equipment") => {
    if (isLocked) return;
    setStickerDraft(s.drivingSticker);
    setEquipmentDraft(s.equipment.join("，"));
    setCategory(getDigitalSticker(s.drivingSticker).category);
    setEditor(next);
  };
  const toggle = (
    key:
      | "stickerPublic"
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
      disabled={isLocked}
      onClick={() => patch({ [key]: !s[key] })}
    >
      <span>
        <b>{title}</b>
        <small>{note}</small>
      </span>
      <i>{s[key] && <Check size={12} />}</i>
    </button>
  );
  const progress = (r: NearRequest, status: NearRequest["status"]) => {
    if (isLocked) return;
    d({ type: "near-progress", id: r.id, status, actor: s.inboxAs });
  };

  // The parent also removes this surface until the driver actively resumes.
  if (isLocked) return null;

  return (
    <div className="ctr">
      <div className="ctr-heading">
        <div>
          <span className="cockpit-eyebrow">MY LITTLE MOVING ROOM</span>
          <h1>
            {tab === "car"
              ? "来装扮一下我的爱车"
              : tab === "inbox"
                ? "请求处理 · 接收端演练"
                : tab === "status"
                  ? "本车状态与独立权限"
                  : "权限与演练说明"}
          </h1>
        </div>
        <span className="ctr-parked">
          <ShieldCheck size={14} /> 驻车中
        </span>
      </div>
      {!hideTabs && (
        <nav className="ctr-tabs" aria-label="本车中心内容">
          {(
            [
              ["car", "本车装扮"],
              ["status", "状态与权限"],
              ["inbox", "请求处理"],
              ["help", "演练说明"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => {
                setTab(id);
                setEditor(null);
              }}
            >
              {label}
              {id === "inbox" && pendingCount > 0 && (
                <span>{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>
      )}

      {tab === "car" && (
        <>
          <div className="ctr-my-car">
            <section className="ctr-car-hero" aria-label="我的车与数字车贴">
              <div className="ctr-car-title">
                <div>
                  <span>我的移动小空间</span>
                  <h2>{s.carAlias || "还没起名的小客厅"}</h2>
                </div>
                <span className="ctr-theme-name">
                  <Sparkles size={12} />
                  {s.skin}
                </span>
              </div>
              <div className="ctr-car-scene">
                <CarArtwork skin={s.skin} />
                <button
                  className="ctr-sticker"
                  onClick={() => openEditor("sticker")}
                  aria-label="编辑我的数字车贴"
                >
                  <span className="ctr-sticker-kicker">
                    DIGITAL STICKER <Pencil size={11} />
                  </span>
                  <strong>{sticker.text || "给今天的路，留一句话"}</strong>
                </button>
              </div>
              <div className="ctr-car-personality">
                <div className="ctr-dress-actions">
                  <button
                    className="ctr-button ctr-primary"
                    aria-expanded={galleryOpen}
                    onClick={() => {
                      if (isLocked) return;
                      setGalleryOpen(!galleryOpen);
                      setEditor(null);
                    }}
                  >
                    {galleryOpen ? "收起车衣图库" : "展开车衣图库 · 预览与应用"}{" "}
                    <Sparkles size={14} />
                  </button>
                  <button
                    className="ctr-button"
                    onClick={() => openEditor("sticker")}
                  >
                    编辑数字车贴 <Pencil size={14} />
                  </button>
                </div>
                <div className="ctr-chips">
                  {s.carFeatures.slice(0, 3).map(feature => (
                    <span key={feature}>{feature}</span>
                  ))}
                </div>
                <button
                  className="ctr-text-button"
                  onClick={() => handoff("cards", "我的爱车 · 完整资料与授权")}
                >
                  手机管理完整资料与授权 <Smartphone size={14} />
                </button>
              </div>
            </section>

            <aside className="ctr-car-side">
              <section
                className="ctr-equipment-summary"
                aria-label="装备自述与互助响应"
              >
                <span className="ctr-mini-label">HELP SOMEONE NEARBY</span>
                <div className="ctr-label">
                  <b>随车装备与互助</b>
                  <button
                    className="ctr-text-button"
                    onClick={() => openEditor("equipment")}
                  >
                    编辑 <Pencil size={13} />
                  </button>
                </div>
                <div className="ctr-chips">
                  {s.equipment.length ? (
                    s.equipment.map(x => <span key={x}>{x}</span>)
                  ) : (
                    <span>还没填写装备</span>
                  )}
                </div>
                <div className="ctr-help-readiness">
                  <span>资源联系入口</span>
                  <b>{s.resourceOptIn ? "已开放" : "未开放"}</b>
                  <span>AED 演练状态</span>
                  <b>{s.resourceState}</b>
                </div>
                <p className="ctr-foot">
                  装备是自述，登记不代表此刻可取或可交付。
                </p>
                <button
                  className="ctr-button ctr-response-link"
                  onClick={() => setTab("status")}
                >
                  管理本次互助响应 <ChevronRight size={14} />
                </button>
                <button
                  className="ctr-text-button"
                  onClick={() => handoff("help", "附近互助 · 先帮助有需要的人")}
                >
                  手机看看附近互助 <Smartphone size={14} />
                </button>
              </section>
              <section className="ctr-owner" aria-label="主人的相处节奏">
                <span className="ctr-mini-label">
                  THE PERSON BEHIND THE WHEEL
                </span>
                <div className="ctr-owner-name">
                  <span aria-hidden="true">
                    {Array.from(s.nickname || "我")[0]}
                  </span>
                  <h3>{s.nickname || "我"}</h3>
                </div>
                <p>{s.bio}</p>
                <div className="ctr-owner-pace">
                  <HeartHandshake size={17} />
                  <span>{s.connectionPace || "按自己的节奏，慢慢认识"}</span>
                </div>
                <div className="ctr-chips ctr-owner-hobbies">
                  {s.hobbies.slice(0, 3).map(x => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                {s.carConversationHooks[0] && (
                  <p className="ctr-conversation">
                    <MessageCircle size={14} />
                    {s.carConversationHooks[0]}
                  </p>
                )}
              </section>
            </aside>
          </div>
          {galleryOpen && (
            <section className="ctr-wrap-panel" aria-label="驻车车衣预览与应用">
              <WrapGallery
                state={s}
                dispatch={action => {
                  if (!isLocked) d(action);
                }}
                notify={notify}
              />
            </section>
          )}
          <div className="ctr-quick-row">
            <button onClick={() => setTab("status")}>
              <span className="ctr-presence-dot" />
              <span>此刻 · {s.nearbyPresence}</span>
              <ChevronRight size={15} />
            </button>
            <button onClick={() => setTab("inbox")}>
              <Radio size={15} />
              <span>
                {pendingCount ? `${pendingCount} 条请求待处理` : "请求收件箱"}
              </span>
              <ChevronRight size={15} />
            </button>
          </div>

          {editor && (
            <section
              ref={editorRef}
              className="ctr-card ctr-editor"
              aria-label={
                editor === "sticker" ? "数字车贴编辑" : "随车装备编辑"
              }
            >
              <div className="ctr-editor-heading">
                <div>
                  <span className="ctr-mini-label">MAKE IT YOURS</span>
                  <h2>
                    {editor === "sticker"
                      ? "今天想贴哪一句？"
                      : "车里带了些什么？"}
                  </h2>
                </div>
                <button
                  className="ctr-close"
                  aria-label="关闭编辑，不保存草稿"
                  onClick={() => setEditor(null)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="ctr-editor-tabs">
                <button
                  className={editor === "sticker" ? "active" : ""}
                  aria-pressed={editor === "sticker"}
                  onClick={() => openEditor("sticker")}
                >
                  数字车贴
                </button>
                <button
                  className={editor === "equipment" ? "active" : ""}
                  aria-pressed={editor === "equipment"}
                  onClick={() => openEditor("equipment")}
                >
                  随车装备
                </button>
              </div>
              {editor === "sticker" ? (
                <>
                  <div className="ctr-category-tabs" aria-label="车贴类目">
                    {stickerCategories.map(x => (
                      <button
                        key={x}
                        className={category === x ? "active" : ""}
                        aria-pressed={category === x}
                        onClick={() => setCategory(x)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  <div className="ctr-sticker-options">
                    {digitalStickers
                      .filter(x => x.category === category)
                      .map(x => (
                        <button
                          key={x.text}
                          className={stickerDraft === x.text ? "active" : ""}
                          aria-pressed={stickerDraft === x.text}
                          onClick={() => setStickerDraft(x.text)}
                        >
                          {x.text}
                          {stickerDraft === x.text && <Check size={14} />}
                        </button>
                      ))}
                  </div>
                  <label className="ctr-input-label">
                    也可以自己写一句
                    <input
                      value={stickerDraft}
                      maxLength={28}
                      placeholder="最多 28 字，按你的说法写"
                      onChange={e =>
                        setStickerDraft(
                          Array.from(e.target.value).slice(0, 28).join("")
                        )
                      }
                    />
                    <small>{Array.from(stickerDraft).length} / 28</small>
                  </label>
                  <div className="ctr-editor-bottom">
                    <p className="ctr-foot">
                      保存只改车贴；对外展示在“状态与权限”单独开启。
                    </p>
                    <button
                      className="ctr-button ctr-primary"
                      disabled={!stickerDraft.trim()}
                      onClick={() => {
                        patch({
                          drivingSticker: Array.from(stickerDraft.trim())
                            .slice(0, 28)
                            .join(""),
                        });
                        setEditor(null);
                        notify("数字车贴已保存，公开设置未改变。");
                      }}
                    >
                      保存车贴 <Check size={15} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="ctr-equipment-options" aria-label="装备多选">
                    {equipmentOptions.map(x => (
                      <button
                        key={x}
                        className={draftEquipment.includes(x) ? "active" : ""}
                        aria-pressed={draftEquipment.includes(x)}
                        onClick={() =>
                          setEquipmentDraft(
                            (draftEquipment.includes(x)
                              ? draftEquipment.filter(y => y !== x)
                              : [...draftEquipment, x]
                            ).join("，")
                          )
                        }
                      >
                        {draftEquipment.includes(x) && <Check size={13} />}
                        {x}
                      </button>
                    ))}
                  </div>
                  <label className="ctr-input-label">
                    编辑装备清单
                    <textarea
                      rows={2}
                      maxLength={160}
                      value={equipmentDraft}
                      placeholder="也可以自写，用逗号分隔；最多 12 项"
                      onChange={e => setEquipmentDraft(e.target.value)}
                    />
                  </label>
                  <div className="ctr-editor-bottom">
                    <p className="ctr-foot">
                      仅保存装备自述，不改变资源联系入口、设备状态或持有人。
                    </p>
                    <button
                      className="ctr-button ctr-primary"
                      onClick={() => {
                        patch({ equipment: draftEquipment });
                        setEditor(null);
                        notify("装备自述已保存，资源权限与状态未改变。");
                      }}
                    >
                      保存装备 <Check size={15} />
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}

      {tab === "status" && (
        <div className="ctr-columns">
          <section className="ctr-card">
            <div className="ctr-label">
              <b>此刻，按自己的节奏</b>
              <span>本次状态</span>
            </div>
            <div className="ctr-presences">
              {presences.map(p => (
                <button
                  key={p}
                  className={s.nearbyPresence === p ? "active" : ""}
                  aria-pressed={s.nearbyPresence === p}
                  onClick={() => patch({ nearbyPresence: p })}
                >
                  {p}
                </button>
              ))}
            </div>
            {toggle("presencePublic", "公开此刻状态", "只公开你选择的此刻状态")}
            {toggle(
              "stickerPublic",
              "对外展示数字车贴",
              "不联动人卡、区位或联系权限"
            )}
            {toggle(
              "locationPublic",
              "公开本次模拟区位",
              "不等于实时定位或轨迹共享"
            )}
            {toggle("chatOptIn", "接受话题联系请求", "拒绝社交不阻断工具通知")}
            {toggle("toolsOptIn", "接收挪车等工具通知", "不授予车辆控制权")}
            <div className="ctr-driver">
              <label>
                本次使用人
                <select
                  value={s.driverId}
                  onChange={e => {
                    if (!isLocked)
                      d({
                        type: "driver",
                        value: e.target.value as "self" | "guest",
                      });
                  }}
                >
                  <option value="self">本人</option>
                  <option value="guest">另一驾驶者（演练）</option>
                </select>
              </label>
            </div>
            <label className="ctr-select">
              工具通知接收人
              <select
                value={s.toolReceiver}
                onChange={e =>
                  patch({ toolReceiver: e.target.value as "self" | "guest" })
                }
              >
                <option value="self">本人</option>
                <option value="guest">另一授权接收人（演练）</option>
              </select>
            </label>
          </section>
          <section className="ctr-card">
            <div className="ctr-label">
              <b>本次在场与资源</b>
              <span>各自独立</span>
            </div>
            <div className="ctr-session-summary">
              <span>本次车辆</span>
              <b>{s.myCarConfirmed ? "本人已确认" : "尚未确认"}</b>
            </div>
            <button
              className="ctr-button"
              onClick={() => patch({ myCarConfirmed: !s.myCarConfirmed })}
            >
              {s.myCarConfirmed
                ? "撤回本次车辆确认"
                : "本人确认这次使用的车 · 模拟"}
            </button>
            <div className="ctr-session-summary">
              <span>车卡 / 人卡范围</span>
              <b>
                {s.carVisibility} / {s.profileVisibility}
              </b>
            </div>
            <button
              className="ctr-text-button"
              onClick={() => handoff("cards", "我的卡 · 独立可见范围")}
            >
              手机管理卡片范围 <Smartphone size={14} />
            </button>
            <button
              className="ctr-button ctr-discovery"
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
                patch({ discoverable: !s.discoverable });
              }}
            >
              {s.discoverable ? "暂停本次被发现" : "允许本次被发现"}
              <ArrowRight size={15} />
            </button>
            {toggle(
              "resourceOptIn",
              "开放资源联系入口",
              "装备清单不代表设备随时可取"
            )}
            <div className="ctr-resource-fields">
              <label>
                资源持有人
                <select
                  value={s.resourceHolder}
                  onChange={e =>
                    patch({
                      resourceHolder: e.target.value as "self" | "guest",
                    })
                  }
                >
                  <option value="self">本人</option>
                  <option value="guest">另一持有人（演练）</option>
                </select>
              </label>
              <label>
                本车 AED 演练状态
                <select
                  value={s.resourceState}
                  onChange={e =>
                    patch({ resourceState: e.target.value as ResourceState })
                  }
                >
                  {resourceStates.map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="ctr-foot ctr-warning">
              资源状态均为演练，未核验真实设备，不用于急救。
            </p>
            <button className="ctr-text-button" onClick={() => setTab("help")}>
              查看权限与演练说明 <ChevronRight size={14} />
            </button>
          </section>
        </div>
      )}

      {tab === "inbox" && (
        <div className="ctr-inbox">
          <div
            className={
              "ctr-actor " + (s.inboxAs === "self" ? "" : "ctr-actor-demo")
            }
          >
            <Users size={20} />
            <div>
              <b>
                {s.inboxAs === "self"
                  ? "本人接收端 · 本地演练"
                  : "已切换为示例接收端 · 本地演练"}
              </b>
              <p>仅扮演下列接收人，不代表本人有权处理他人的真实事项。</p>
            </div>
            <select
              aria-label="演练接收人"
              value={s.inboxAs}
              onChange={e => patch({ inboxAs: e.target.value })}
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
                手机或中控提交请求后，明确选择对应提供者演练接收与处理。不自动切换身份，不生成虚假的本人来信。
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
                  <span>{requestStatusLabel(r)}</span>
                </div>
                <h3>{r.topic}</h3>
                <p>
                  发送者：{actorName(s, r.sender)} · 接收者：
                  {actorName(s, receiverFor(s, r))}
                </p>
                {r.resourceId && (
                  <div className="ctr-session-summary">
                    <span>供给行动</span>
                    <b>
                      {r.assistance === "borrow" && !r.returnable
                        ? "领取物资"
                        : r.assistance
                          ? assistanceLabels[r.assistance]
                          : "资源交接"}
                    </b>
                    <span>请求数量 / 当前可用</span>
                    <b>
                      {r.resourceUnits ?? 1} /{" "}
                      {getResourceAvailability(
                        s,
                        r.resourceId,
                        r.resourceStock ?? 0,
                        r.returnable ?? true
                      )}
                    </b>
                    {r.returnable && (
                      <>
                        <span>归还约定</span>
                        <b>{r.returnPlan}</b>
                      </>
                    )}
                  </div>
                )}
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
                    正在处理仅为接收人声明，需请求者核实通路恢复；不代表车已移动。
                  </p>
                )}
                {r.status === "accepted" && r.kind === "resource" && (
                  <button
                    className="ctr-button ctr-primary"
                    onClick={() => progress(r, "ready")}
                  >
                    {r.assistance === "assist"
                      ? "核对资源与到场安排"
                      : r.assistance === "deliver"
                        ? "核对资源与送达安排"
                        : "核对：资源可取"}
                  </button>
                )}
                {r.status === "ready" &&
                  r.kind === "resource" &&
                  (!r.resourceId || r.assistance !== "borrow") && (
                    <button
                      className="ctr-button"
                      onClick={() => progress(r, "delivering")}
                    >
                      {r.assistance === "assist"
                        ? "声明前往协助"
                        : "持有人确认运送"}
                    </button>
                  )}
                {r.status === "accepted" && r.kind === "chat" && (
                  <>
                    <p className="ctr-foot">
                      临时沟通已开放，不成为长期好友。完整沟通留在手机。
                    </p>
                    <button
                      className="ctr-button"
                      onClick={() => {
                        if (!isLocked)
                          d({
                            type: "near-message",
                            id: r.id,
                            actor: s.inboxAs,
                            text: "可以，先从这个话题聊起。",
                          });
                      }}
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
                {r.status === "delivering" && (
                  <p className="ctr-foot">
                    {r.assistance === "assist"
                      ? "已声明前往协助"
                      : "持有人已声明运送"}
                    ，仍需请求者确认资源交付，不代表车辆问题已解决。
                  </p>
                )}
                {r.kind === "resource" &&
                  r.resourceId &&
                  r.status === "resolved" && (
                    <div>
                      <p>
                        <b>
                          {r.returnable
                            ? r.loanState === "returned"
                              ? "工具已归还"
                              : "工具借出"
                            : "消耗品已交付，无需归还"}
                        </b>
                        {" · "}接收人：{actorName(s, r.sender)} · 数量{" "}
                        {r.resourceUnits ?? 1}
                      </p>
                      {r.returnable && <p>归还计划：{r.returnPlan}</p>}
                      {r.returnable && r.loanState === "return-declared" && (
                        <button
                          className="ctr-button ctr-primary"
                          disabled={isLocked || receiverFor(s, r) !== s.inboxAs}
                          onClick={() => {
                            if (!isLocked && receiverFor(s, r) === s.inboxAs)
                              d({
                                type: "near-return",
                                id: r.id,
                                actor: s.inboxAs,
                                stage: "returned",
                              });
                          }}
                        >
                          确认已归还
                        </button>
                      )}
                      {r.loanState === "out" && (
                        <p className="ctr-foot">
                          等待请求者发起归还；借出数量尚未恢复。
                        </p>
                      )}
                      {r.loanState === "returned" && (
                        <p className="ctr-foot">
                          归还交接已确认，可用数量已恢复。
                        </p>
                      )}
                      <p className="ctr-foot">
                        车辆 / 需求结果：
                        {r.problemResult === "resolved"
                          ? "请求者记录已解决"
                          : r.problemResult === "unresolved"
                            ? "仍未解决"
                            : "暂未判断"}
                        。不影响交付或归还。
                      </p>
                    </div>
                  )}
                <small className="ctr-foot">
                  全部本地模拟，无真实通知、召唤或急救配送。
                </small>
              </article>
            ))
          )}
        </div>
      )}

      {tab === "help" && (
        <section className="ctr-card ctr-help">
          <span className="ctr-mini-label">A FEW THINGS TO KNOW</span>
          <h2>自己的空间，自己的边界。</h2>
          <div>
            <h3>看见自己，不等于公开自己</h3>
            <p>
              驻车中控是本人的摘要。人卡、车卡、数字车贴、此刻状态与模拟区位独立控制；保存车贴或装备不会自动开启任何公开许可。车辆被发现仍需本人确认本次车辆、区位许可和公开车卡。
            </p>
          </div>
          <div>
            <h3>三种角色，不必是同一个人</h3>
            <p>
              本次驾驶者、工具通知接收人和资源持有人各自独立。换人会撤回前一人的此刻状态、区位公开及话题许可，不改变车卡作品、装备或资源持有权。“行程紧张”不赋予道路优先权。
            </p>
          </div>
          <div>
            <h3>装备是自述，资源响应要另行确认</h3>
            <p>
              随车装备清单不是急救可取承诺。资源联系入口、AED
              演练状态和持有人单独设置；没有真实设备核验、120
              联动或配送。真实紧急情况立即拨打120 / 119，不等待App。
            </p>
          </div>
          <div>
            <h3>请求必须由对应接收人处理</h3>
            <p>
              “请求处理”可切换演练身份，示例接收端不代表本人拥有真实处理权。挪车由请求者核实通路恢复；资源由请求者确认收到。借工具、带到车旁与到场协助分别选择，不需要
              credits。工具归还须请求者发起、对应持有人确认；物资交付不等于车辆或需求已解决。
            </p>
          </div>
          <div>
            <h3>先专注路上，再主动继续</h3>
            <p>
              驾驶、接管或状态未知时，中控收起内容与编辑。恢复驻车后仍需主动点“继续驻车体验”，不会自动展开。车主题是虚拟卡面，不控制或认证真实车辆；IP
              主题仅作未授权概念演示。
            </p>
          </div>
          <button
            className="ctr-button"
            onClick={() => handoff("help", "帮助与公共资源演练")}
          >
            手机查看帮助 <Smartphone size={15} />
          </button>
        </section>
      )}
    </div>
  );
}
