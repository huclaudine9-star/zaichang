import { useEffect, useId, useState } from "react";
import {
  ArrowRight,
  Check,
  Gift,
  Heart,
  LockKeyhole,
  MessageCircle,
  Package,
  Send,
  Truck,
  X,
} from "lucide-react";
import { canSee } from "./cards";
import { locked, type DemoProps } from "./model";
import {
  getSpot,
  requestAllowed,
  requestStatus,
  type NearRequest,
} from "./nearby";
import "./parking.css";

export type CarActionsProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify"
> & {
  cardId: string;
  resourceName?: string;
  initialKind?: NearRequest["kind"];
  compact?: boolean;
};
const kindLabel: Record<NearRequest["kind"], string> = {
  chat: "联系请求",
  move: "挪车请求",
  resource: "资源请求",
};

/** Only sender-side actions. Receivers explicitly respond in the cockpit inbox. */
export default function CarActions({
  state,
  dispatch,
  notify,
  cardId,
  resourceName,
  initialKind,
  compact = false,
}: CarActionsProps) {
  const [panel, setPanel] = useState<NearRequest["kind"] | "gift" | null>(
    initialKind ?? (resourceName ? "resource" : null)
  );
  const [topic, setTopic] = useState(
    resourceName ? `请核对${resourceName}的当前状况、数量与取送方式` : ""
  );
  const [reason, setReason] = useState("");
  const [consent, setConsent] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const id = useId();
  useEffect(() => {
    setPanel(initialKind ?? (resourceName ? "resource" : null));
    setTopic(
      resourceName ? `请核对${resourceName}的当前状况、数量与取送方式` : ""
    );
    setReason("");
    setConsent(false);
    setDrafts({});
  }, [
    cardId,
    resourceName,
    initialKind,
    state.vehicle,
    state.bound,
    state.resumeNeeded,
  ]);

  const spot = getSpot(state, cardId);
  const own = cardId === "self";
  const cardScope = spot?.card.carVisibility;
  // Validate before rendering names, prompts, transaction records or controls.
  if (!spot || !cardScope || !canSee(cardScope, own ? "self" : "nearby", false))
    return null;
  if (own) return null;

  const disabled = locked(state, "phone");
  const liked = state.likedCars.includes(cardId);
  const gift = state.creditGifts.find(item => item.target === cardId);
  const requests = state.nearRequests.filter(
    item => item.target === cardId && item.sender === "self"
  );
  const active = (kind: NearRequest["kind"]) =>
    requests.some(
      item =>
        item.kind === kind && !["resolved", "declined"].includes(item.status)
    );
  const targetLabel = spot.card.carAlias || "这张车卡";
  const togglePanel = (next: typeof panel) => {
    setPanel(panel === next ? null : next);
    setTopic("");
    setReason("");
    setConsent(false);
  };
  const submitRequest = (kind: NearRequest["kind"]) => {
    if (disabled || !requestAllowed(state, cardId, kind) || active(kind))
      return;
    if (!topic.trim() || !consent) {
      notify("请填写具体事项并确认接收对象；这只是本地演练。");
      return;
    }
    dispatch({
      type: "near-request",
      target: cardId,
      kind,
      topic: topic.trim(),
    });
    setPanel(null);
    setTopic("");
    setConsent(false);
  };

  return (
    <section
      className="nbr nbr-actions"
      aria-label={`${targetLabel}的独立互动动作`}
    >
      {!compact && (
        <>
          <div className="nbr-section-heading">
            <h3>点个赞，或一起做点什么</h3>
          </div>
          <div className="nbr-action-row">
            <button
              type="button"
              className={`nbr-btn ${liked ? "nbr-chosen" : ""}`}
              aria-pressed={liked}
              disabled={disabled || liked}
              onClick={() => dispatch({ type: "near-like", target: cardId })}
            >
              <Heart
                size={15}
                fill={liked ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {liked ? "已点赞" : "点赞"}
            </button>
            <button
              type="button"
              className="nbr-btn nbr-btn-yellow"
              disabled={disabled || Boolean(gift) || state.credits < 1}
              aria-expanded={panel === "gift"}
              onClick={() => togglePanel("gift")}
            >
              <Gift size={15} aria-hidden="true" />
              {gift ? "已赠 1 credit" : "赠 1 credit"}
            </button>
          </div>
          <p className="nbr-note">
            点个赞就好，不会自动加好友；credits 不购买回应或资源优先。
          </p>
        </>
      )}
      {gift && (
        <div className="nbr-ledger" role="status">
          <Check size={15} aria-hidden="true" />
          <div>
            <b>本地账目已记录：赠出 {gift.amount} credit</b>
            <p>
              接收车卡：{targetLabel} · 本次累计收到{" "}
              {state.receivedCredits[cardId] ?? 0} credit
            </p>
            <p>
              理由：{gift.reason} · 你的余额 {state.credits} credit
            </p>
          </div>
        </div>
      )}
      {panel === "gift" && !gift && (
        <form
          className="nbr-form"
          onSubmit={event => {
            event.preventDefault();
            if (
              disabled ||
              state.credits < 1 ||
              !reason.trim() ||
              !consent ||
              state.creditGifts.some(item => item.target === cardId)
            )
              return;
            dispatch({
              type: "near-gift",
              target: cardId,
              reason: reason.trim(),
              id: `gift-${cardId}`,
            });
            setPanel(null);
            setReason("");
            setConsent(false);
          }}
        >
          <div className="nbr-section-heading">
            <b>确认赠送对象与理由</b>
            <button
              type="button"
              className="nbr-icon-btn"
              aria-label="取消赠点"
              onClick={() => setPanel(null)}
            >
              <X size={16} />
            </button>
          </div>
          <p className="nbr-small">
            接收：{targetLabel}{" "}
            的示例接收账户；不推定车主、当前驾驶者或工具持有人为同一人。
          </p>
          <label className="nbr-field" htmlFor={`${id}-gift`}>
            为什么欣赏这张车卡？
            <textarea
              id={`${id}-gift`}
              value={reason}
              maxLength={80}
              rows={2}
              placeholder="例如：这句车贴把我逗笑了"
              onChange={event => setReason(event.target.value)}
            />
          </label>
          <label className="nbr-check">
            <input
              type="checkbox"
              checked={consent}
              onChange={event => setConsent(event.target.checked)}
            />
            <span>
              确认向 {targetLabel} 赠 1 credit；从余额 {state.credits}{" "}
              扣除，本次每卡仅一次。
            </span>
          </label>
          <button
            className="nbr-btn nbr-btn-blue nbr-wide"
            disabled={
              disabled || !reason.trim() || !consent || state.credits < 1
            }
          >
            确认赠送 1 credit <ArrowRight size={15} />
          </button>
        </form>
      )}

      {!compact && (
        <div className="nbr-request-actions">
          {(["chat", "move", "resource"] as const).map(kind => {
            const allowed = requestAllowed(state, cardId, kind);
            const Icon =
              kind === "chat"
                ? MessageCircle
                : kind === "move"
                  ? Truck
                  : Package;
            return (
              <button
                key={kind}
                type="button"
                className="nbr-btn"
                disabled={disabled || !allowed || active(kind)}
                aria-expanded={panel === kind}
                onClick={() => togglePanel(kind)}
              >
                <Icon size={15} aria-hidden="true" />
                {active(kind)
                  ? `${kindLabel[kind]}处理中`
                  : allowed
                    ? kindLabel[kind]
                    : `${kindLabel[kind]}未开放`}
              </button>
            );
          })}
        </div>
      )}
      {!compact && (
        <p className="nbr-note">
          联系、挪车与资源各自授权；不愿聊天不等于拒绝工具事项。
        </p>
      )}
      {panel &&
        panel !== "gift" &&
        requestAllowed(state, cardId, panel) &&
        !active(panel) && (
          <form
            className="nbr-form"
            onSubmit={event => {
              event.preventDefault();
              submitRequest(panel);
            }}
          >
            <div className="nbr-section-heading">
              <b>{kindLabel[panel]} · 先确认事项</b>
              <button
                type="button"
                className="nbr-icon-btn"
                aria-label="取消请求"
                onClick={() => setPanel(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p className="nbr-small">
              对应车卡：{targetLabel}。交给
              {panel === "chat"
                ? "本次联系接收人"
                : panel === "move"
                  ? "工具接收人"
                  : "资源持有人"}
              ，未真实发送。
            </p>
            {panel === "chat" && (
              <div className="nbr-chips">
                {spot.card.carHooks.map(hook => (
                  <button
                    type="button"
                    key={hook}
                    className={`nbr-chip ${topic === hook ? "nbr-chosen" : ""}`}
                    onClick={() => setTopic(hook)}
                  >
                    {hook}
                  </button>
                ))}
              </div>
            )}
            <label className="nbr-field" htmlFor={`${id}-topic`}>
              {panel === "chat"
                ? "想聊的话题"
                : panel === "move"
                  ? "具体挪车原因"
                  : "要核对的资源与取用方式"}
              <textarea
                id={`${id}-topic`}
                rows={2}
                maxLength={160}
                value={topic}
                onChange={event => setTopic(event.target.value)}
                placeholder={
                  panel === "chat"
                    ? "例如：周末愿意一起去公园吗？"
                    : panel === "move"
                      ? "例如：公共通路被挡，请接收人核对后处理"
                      : "例如：请核对设备在位、维护与取用方式；此为演练"
                }
              />
            </label>
            <label className="nbr-check">
              <input
                type="checkbox"
                checked={consent}
                onChange={event => setConsent(event.target.checked)}
              />
              <span>
                确认向 {targetLabel} 的
                {panel === "chat"
                  ? "联系接收人"
                  : panel === "move"
                    ? "工具接收人"
                    : "资源持有人"}
                提交上述演练事项，等待对方明确回应。
              </span>
            </label>
            <button
              className="nbr-btn nbr-btn-blue nbr-wide"
              disabled={disabled || !topic.trim() || !consent}
            >
              <Send size={15} />
              确认提交{kindLabel[panel]}
            </button>
          </form>
        )}
      {disabled && (
        <p className="nbr-warning" role="status">
          绑定驾驶状态受限，请安全驻车并主动恢复后再互动。
        </p>
      )}
      <div className="nbr-transactions" aria-live="polite">
        {requests.map(request => (
          <article key={request.id} className="nbr-transaction">
            <div className="nbr-section-heading">
              <b>{kindLabel[request.kind]}</b>
              <span className="nbr-status">
                {requestStatus[request.status]}
              </span>
            </div>
            <p className="nbr-small">{request.topic}</p>
            {request.status === "submitted" && (
              <p className="nbr-note">
                等待接收人在中控演练明确回应；提交不是接受，更不代表车辆移动或设备到达。
              </p>
            )}
            {request.status === "declined" && (
              <p className="nbr-note">
                本事项暂未被接受；其他独立授权仍各自有效。
              </p>
            )}
            {request.kind === "chat" && request.status === "accepted" && (
              <div className="nbr-chat">
                <p className="nbr-note">
                  本次临时文本沟通 · 不会成为长期好友 · 未真实发消息
                </p>
                <ol className="nbr-message-list">
                  {request.messages.map((message, index) => (
                    <li key={`${request.id}-${index}`}>
                      <b>{message.author}</b>
                      <p>{message.text}</p>
                    </li>
                  ))}
                </ol>
                {!request.messages.length && (
                  <p className="nbr-small">
                    对方已接受，可以从刚才的话题开始。
                  </p>
                )}
                <form
                  className="nbr-message-form"
                  onSubmit={event => {
                    event.preventDefault();
                    const text = (drafts[request.id] ?? "").trim();
                    if (
                      disabled ||
                      !text ||
                      request.sender !== "self" ||
                      !requestAllowed(state, cardId, "chat")
                    )
                      return;
                    dispatch({
                      type: "near-message",
                      id: request.id,
                      actor: "self",
                      text,
                    });
                    setDrafts(current => ({ ...current, [request.id]: "" }));
                  }}
                >
                  <label className="nbr-field">
                    临时消息
                    <input
                      maxLength={160}
                      value={drafts[request.id] ?? ""}
                      onChange={event =>
                        setDrafts(current => ({
                          ...current,
                          [request.id]: event.target.value,
                        }))
                      }
                      placeholder="只聊本次话题"
                      disabled={
                        disabled || !requestAllowed(state, cardId, "chat")
                      }
                    />
                  </label>
                  <button
                    className="nbr-btn nbr-btn-blue"
                    aria-label="发送本地临时消息"
                    disabled={
                      disabled ||
                      !(drafts[request.id] ?? "").trim() ||
                      !requestAllowed(state, cardId, "chat")
                    }
                  >
                    <Send size={15} />
                  </button>
                </form>
              </div>
            )}
            {request.kind === "move" && request.status === "accepted" && (
              <p className="nbr-note">
                只确认收到；尚未声明处理，不能确认通路已恢复。
              </p>
            )}
            {request.kind === "resource" && request.status === "accepted" && (
              <p className="nbr-note">
                持有人只确认收到；设备是否可取仍待核对。
              </p>
            )}
            {((request.kind === "move" && request.status === "handling") ||
              (request.kind === "resource" &&
                ["ready", "delivering"].includes(request.status))) && (
              <div className="nbr-resolve">
                <p className="nbr-note">
                  {request.kind === "move"
                    ? "对方仅声明正在处理。请你实际核实通路恢复，才结束演练事项。"
                    : "持有人声明可取 / 运送，不代表已交付。请核实取到资源后结束演练事项。"}
                </p>
                <button
                  type="button"
                  className="nbr-btn nbr-btn-blue"
                  disabled={disabled}
                  onClick={() =>
                    dispatch({
                      type: "near-progress",
                      id: request.id,
                      actor: "self",
                      status: "resolved",
                    })
                  }
                >
                  <Check size={15} />
                  {request.kind === "move"
                    ? "我已核实通路恢复（演练）"
                    : "我已核实取到资源（演练）"}
                </button>
              </div>
            )}
            {request.status === "resolved" && (
              <p className="nbr-note">
                请求者已核实解决 · 仅本地演练记录，不是实车操作或急救证据。
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
