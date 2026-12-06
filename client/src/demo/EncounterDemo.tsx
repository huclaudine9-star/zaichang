import { useId, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Heart,
  LockKeyhole,
  MessageCircle,
  ScanLine,
  Tent,
  UserRound,
  X,
} from "lucide-react";
import { canSee } from "./cards";
import {
  canJoin,
  getActivity,
  locked,
  memberCount,
  reducer,
  type Action,
  type DemoProps,
  type DemoState,
} from "./model";
import {
  actorName,
  getSpot,
  parkingCards,
  receiverFor,
  reduceNearAction,
  requestAllowed,
  type NearRequest,
} from "./nearby";
import UnifiedCard from "./UnifiedCard";
import "./cards.css";
import "./encounter-demo.css";

export type EncounterDemoProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
>;
export const encounterTarget = "camp-host";
export const encounterCode = "zaichang:card:camp-host";
export const appreciationTopics = ["配色很好看", "想问这张贴膜"] as const;
export const encounterApplicationTopic =
  "申请同行 · 一张折叠椅的下午 · 各自到达，不撮合搭车";
export type EncounterIntent = "open" | "closed" | "expired";
type Phase =
  | "identify"
  | "card"
  | "appreciate"
  | "invite"
  | "participate"
  | "done";
const phases: { id: Phase; label: string }[] = [
  { id: "identify", label: "识别" },
  { id: "card", label: "合卡" },
  { id: "appreciate", label: "欣赏" },
  { id: "invite", label: "同行" },
  { id: "participate", label: "参加" },
  { id: "done", label: "结束" },
];
const knownTopic = (topic: string) =>
  appreciationTopics.some(value => value === topic) ||
  topic === encounterApplicationTopic;

/** Exact local whitelist only. No URL, camera, ownership claim or scope override. */
export function parseEncounterCode(
  state: DemoState,
  code: string
): string | null {
  if (locked(state, "phone") || code.trim() !== encounterCode) return null;
  const spot = parkingCards(state).find(
    item => item.card.id === encounterTarget
  );
  return spot &&
    canSee(spot.card.carVisibility, "nearby", false) &&
    spot.locationPublic
    ? encounterTarget
    : null;
}

/** Record IDs come from the shared reducer, never from an inferred counter. */
export function findEncounterRequest(
  state: DemoState,
  topic: string
): NearRequest | undefined {
  return state.nearRequests.find(
    request =>
      request.target === encounterTarget &&
      request.sender === "self" &&
      request.kind === "chat" &&
      request.topic === topic
  );
}
function findAppreciation(state: DemoState) {
  return state.nearRequests.find(
    request =>
      request.target === encounterTarget &&
      request.sender === "self" &&
      request.kind === "chat" &&
      appreciationTopics.some(topic => topic === request.topic)
  );
}

export type EncounterCommand =
  | { type: "submit"; topic: string }
  | { type: "receiver"; id: string }
  | { type: "self" }
  | { type: "respond"; id: string; status: "accepted" | "declined" }
  | { type: "close-topic"; id: string }
  | { type: "join"; consent: boolean }
  | { type: "leave" }
  | { type: "finish" };

/** Small local-demo guards; the shared reducer remains authoritative for requests. */
export function encounterActions(
  state: DemoState,
  command: EncounterCommand,
  intent: EncounterIntent = "open"
): Action[] {
  if (locked(state, "phone")) return [];
  // Returning to the real participant is always possible for an unbound visitor.
  if (command.type === "self")
    return state.inboxAs === "self"
      ? []
      : [{ type: "patch", data: { inboxAs: "self" } }];
  if (!parseEncounterCode(state, encounterCode)) return [];
  const request =
    "id" in command
      ? state.nearRequests.find(
          item =>
            item.id === command.id &&
            item.target === encounterTarget &&
            item.sender === "self" &&
            item.kind === "chat" &&
            knownTopic(item.topic)
        )
      : undefined;
  if (command.type === "receiver") {
    if (!request || request.status !== "submitted" || locked(state, "cockpit"))
      return [];
    const receiver = receiverFor(state, request);
    return state.inboxAs === receiver
      ? []
      : [{ type: "patch", data: { inboxAs: receiver } }];
  }
  if (command.type === "respond") {
    if (
      !request ||
      intent !== "open" ||
      locked(state, "cockpit") ||
      state.inboxAs !== receiverFor(state, request)
    )
      return [];
    const action: Action = {
      type: "near-progress",
      id: request.id,
      status: command.status,
      actor: receiverFor(state, request),
    };
    return reduceNearAction(state, action) === state ? [] : [action];
  }
  if (state.inboxAs !== "self") return [];
  if (command.type === "submit") {
    if (
      intent !== "open" ||
      !knownTopic(command.topic) ||
      findEncounterRequest(state, command.topic) ||
      (command.topic !== encounterApplicationTopic &&
        findAppreciation(state)) ||
      !requestAllowed(state, encounterTarget, "chat")
    )
      return [];
    if (command.topic === encounterApplicationTopic) {
      const appreciation = findAppreciation(state);
      if (
        !appreciation ||
        !["resolved", "declined"].includes(appreciation.status) ||
        state.registrations.includes("camp") ||
        state.ended.includes("camp") ||
        !getActivity(state, "camp")
      )
        return [];
    }
    const action: Action = {
      type: "near-request",
      kind: "chat",
      target: encounterTarget,
      topic: command.topic,
    };
    return reduceNearAction(state, action) === state ? [] : [action];
  }
  if (command.type === "close-topic") {
    if (!request || !["submitted", "accepted"].includes(request.status))
      return [];
    // Shared near-progress intentionally has no chat-close transition. This explicit
    // participant-only demo close retains the exact record and frees its single-chat slot.
    return [
      {
        type: "patch",
        data: {
          nearRequests: state.nearRequests.map(item =>
            item.id === request.id ? { ...item, status: "resolved" } : item
          ),
        },
      },
    ];
  }
  if (command.type === "join") {
    const application = findEncounterRequest(state, encounterApplicationTopic);
    if (
      !command.consent ||
      intent !== "open" ||
      application?.status !== "accepted" ||
      !canJoin(state, "camp", 1)
    )
      return [];
    return [{ type: "join", id: "camp", party: 1 }];
  }
  if (command.type === "leave") {
    if (!state.registrations.includes("camp")) return [];
    // Existing leave clears selected-activity contact. Restore that unrelated permission;
    // this demo never asks for friendship or rewrites an existing contact decision.
    return [
      { type: "leave", id: "camp" },
      ...(state.selected === "camp"
        ? [
            {
              type: "patch" as const,
              data: { contact: state.contact, reinvite: state.reinvite },
            },
          ]
        : []),
    ];
  }
  if (command.type === "finish") {
    const closable = state.nearRequests.filter(
      item =>
        item.target === encounterTarget &&
        item.sender === "self" &&
        item.kind === "chat" &&
        knownTopic(item.topic) &&
        ["submitted", "accepted"].includes(item.status)
    );
    const application = findEncounterRequest(state, encounterApplicationTopic);
    const markEnded =
      application?.status === "accepted" &&
      state.registrations.includes("camp") &&
      !state.ended.includes("camp");
    if (!closable.length && !markEnded) return [];
    return [
      {
        type: "patch",
        data: {
          ...(closable.length
            ? {
                nearRequests: state.nearRequests.map(item =>
                  closable.some(value => value.id === item.id)
                    ? { ...item, status: "resolved" as const }
                    : item
                ),
              }
            : {}),
          ...(markEnded ? { ended: [...state.ended, "camp"] } : {}),
        },
      },
    ];
  }
  return [];
}

export function encounterRequestLabel(request: NearRequest) {
  return request.status === "resolved"
    ? "本次话题已关闭 · 不等于加好友"
    : request.status === "accepted"
      ? "演练接收人明确接受 · 不是本人真实回复"
      : request.status === "declined"
        ? "演练接收人暂不接受 · 不催促，也不强迫联系"
        : "本地请求已提交 · 等待明确回应，未自动回复";
}

function initialPhase(state: DemoState): Phase {
  const application = findEncounterRequest(state, encounterApplicationTopic);
  if (state.ended.includes("camp") || application?.status === "resolved")
    return "done";
  if (
    state.registrations.includes("camp") &&
    application?.status === "accepted"
  )
    return "participate";
  if (application) return "invite";
  return findAppreciation(state) ? "appreciate" : "identify";
}

export default function EncounterDemo({
  state,
  dispatch,
  notify,
}: EncounterDemoProps) {
  const id = useId();
  const [phase, setPhase] = useState<Phase>(() => initialPhase(state));
  const [recognized, setRecognized] = useState(() =>
    Boolean(findAppreciation(state))
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [intent, setIntent] = useState<EncounterIntent>("open");
  const appreciation = findAppreciation(state);
  const application = findEncounterRequest(state, encounterApplicationTopic);
  const [reason, setReason] = useState<string>(
    () => appreciation?.topic ?? appreciationTopics[0]
  );
  const [consent, setConsent] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const latest = () => stateRef.current;
  const phoneLocked = locked(state, "phone");
  const receiverLocked = locked(state, "cockpit");
  const visible = Boolean(parseEncounterCode(state, encounterCode));
  const spot = visible ? getSpot(state, encounterTarget) : undefined;
  const activity = getActivity(state, "camp");
  const joined = state.registrations.includes("camp");
  const ended = state.ended.includes("camp");
  const asSelf = state.inboxAs === "self";
  const socialOpen = intent === "open" && visible && asSelf && !phoneLocked;
  const run = (command: EncounterCommand) => {
    const actions = encounterActions(latest(), command, intent);
    // Advance the local snapshot between explicit clicks as well as between renders:
    // double-clicks cannot submit or confirm twice before React commits the parent.
    for (const action of actions) {
      stateRef.current = reducer(latest(), action);
      dispatch(action);
    }
    return actions.length > 0;
  };
  const identify = (value: string) => {
    if (phoneLocked) return;
    if (!parseEncounterCode(latest(), value)) {
      setError(
        "未识别：只接受当前可见的公开白名单样例 zaichang:card:camp-host。URL 不访问，任意文字不当作车辆。"
      );
      setRecognized(false);
      return;
    }
    setError("");
    setRecognized(true);
    setPhase("card");
  };
  const finish = () => {
    if (phoneLocked || !asSelf) return;
    run({ type: "finish" });
    setConsent(false);
    setPhase("done");
    notify("已结束本次演示相遇 · 不自动加好友，不公开资料");
  };
  const requestPanel = (
    request: NearRequest | undefined,
    isApplication = false
  ) =>
    request && (
      <div
        className="ed-request"
        aria-label={isApplication ? "同行申请记录" : "具体欣赏请求记录"}
      >
        <span className="ed-kicker">独立 chat 请求 · 本地状态</span>
        <h3>{request.topic}</h3>
        <p role="status">{encounterRequestLabel(request)}</p>
        <p className="ed-muted">
          发送者：{actorName(state, request.sender)} · 接收对象：
          {actorName(state, receiverFor(state, request))}（样例）
        </p>
        {request.status === "submitted" && asSelf && (
          <>
            <button
              type="button"
              className="ed-button ed-secondary"
              disabled={receiverLocked || intent !== "open"}
              onClick={() => run({ type: "receiver", id: request.id })}
            >
              <UserRound size={16} aria-hidden="true" /> 显式切换到 camp-host
              接收端演练
            </button>
            <p className="ed-muted">
              切换只演练此样例授权接收人，不冒充真人，不证明车辆所有权。接收端需安全驻车并主动恢复。
            </p>
          </>
        )}
        {!asSelf && (
          <div className="ed-role" role="group" aria-label="样例接收端回应演练">
            <b>当前是接收端演练，不是本人视角</b>
            {state.inboxAs === receiverFor(state, request) &&
              request.status === "submitted" && (
                <div className="ed-pair">
                  <button
                    type="button"
                    className="ed-button ed-primary"
                    disabled={receiverLocked || intent !== "open"}
                    onClick={() =>
                      run({
                        type: "respond",
                        id: request.id,
                        status: "accepted",
                      })
                    }
                  >
                    <Check size={15} aria-hidden="true" /> 演练：明确接受
                  </button>
                  <button
                    type="button"
                    className="ed-button ed-secondary"
                    disabled={receiverLocked || intent !== "open"}
                    onClick={() =>
                      run({
                        type: "respond",
                        id: request.id,
                        status: "declined",
                      })
                    }
                  >
                    <X size={15} aria-hidden="true" /> 演练：暂不接受
                  </button>
                </div>
              )}
            {receiverLocked && (
              <p role="status">
                接收端已锁止；访客离车操作许可不等于接收端安全驻车。
              </p>
            )}
            <button
              type="button"
              className="ed-button ed-secondary"
              onClick={() => run({ type: "self" })}
            >
              返回本人视角后再继续 <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        {isApplication &&
          request.status === "accepted" &&
          !joined &&
          !ended && (
            <div className="ed-confirm">
              <b>接受申请 ≠ 已报名</b>
              <label className="ed-check">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={!socialOpen}
                  onChange={event => setConsent(event.target.checked)}
                />
                <span>
                  本人核对公共集合点、时间与不生火条件，确认 1
                  人各自到达。报名不自动公开昵称、电话、车辆或实时位置。
                </span>
              </label>
              <button
                type="button"
                className="ed-button ed-primary"
                disabled={!socialOpen || !consent || !canJoin(state, "camp", 1)}
                onClick={() => {
                  if (run({ type: "join", consent })) {
                    setConsent(false);
                    setPhase("participate");
                    notify("本人已明确确认 1 人演示报名 · 无真实预订");
                  }
                }}
              >
                本人确认参加 · 1 人 <ArrowRight size={16} aria-hidden="true" />
              </button>
              {!canJoin(state, "camp", 1) && (
                <p role="status">名额或活动状态已变化，不能确认报名。</p>
              )}
            </div>
          )}
      </div>
    );

  if (phoneLocked)
    return (
      <section className="ed" aria-label="完整相遇演示已锁止">
        <LockKeyhole size={30} aria-hidden="true" />
        <h2>先专注路上</h2>
        <p>
          绑定驾驶者请安全驻车并主动恢复，再继续演示。不会提交请求、回应或报名。
        </p>
      </section>
    );
  return (
    <section className="ed" aria-label="演一次完整相遇">
      <header className="ed-intro">
        <span className="ed-kicker">一条可选的相遇主线 · 全程样例</span>
        <h1>
          从一张喜欢的贴膜，
          <br />
          到一场自愿的相遇。
        </h1>
        <p>一辆自愿参与的车 + 一个明确开放的意图 + 一次有边界的回应。</p>
      </header>
      <ol className="ed-steps" aria-label="完整相遇进度">
        {phases.map((step, index) => (
          <li
            key={step.id}
            aria-current={phase === step.id ? "step" : undefined}
          >
            <span>{index + 1}</span>
            {step.label}
          </li>
        ))}
      </ol>
      <p className="ed-disclaimer">
        不打开相机、不扫描真实二维码、不访问
        URL；没有真实通知、真人回复或预订。扫码只识别已公开样例车卡，不证明所有权。
      </p>
      {!asSelf && !["appreciate", "invite"].includes(phase) && (
        <div className="ed-role" role="status">
          <b>当前仍在样例接收端演练</b>
          <button
            type="button"
            className="ed-button ed-secondary"
            onClick={() => run({ type: "self" })}
          >
            返回本人视角后再继续
          </button>
        </div>
      )}
      {!visible && (
        <p className="ed-warning" role="status">
          此范围没有当前可见的公开 camp-host
          样例，不能识别、联系或报名。不替车辆打开许可。
        </p>
      )}
      {(phase === "identify" || !recognized) && (
        <section className="ed-panel" aria-label="识别公开样例码">
          <ScanLine size={25} aria-hidden="true" />
          <h2>现场看见痛车，先核对公开车卡</h2>
          <p>这里只演练自愿公开的 Chiikawa 痛车，普通车辆不会被自动识别。</p>
          <code className="ed-code">{encounterCode}</code>
          <button
            type="button"
            className="ed-button ed-primary"
            disabled={!visible}
            onClick={() => {
              setCode(encounterCode);
              identify(encounterCode);
            }}
          >
            读取上方示例码（本地模拟）{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <form
            className="ed-code-form"
            onSubmit={event => {
              event.preventDefault();
              identify(code);
            }}
          >
            <label htmlFor={`${id}-code`}>也可以输入示例码</label>
            <input
              id={`${id}-code`}
              value={code}
              maxLength={160}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-code-note${error ? ` ${id}-error` : ""}`}
              placeholder={encounterCode}
              onChange={event => {
                setCode(event.target.value);
                setError("");
              }}
            />
            <p id={`${id}-code-note`}>
              仅接受这一条白名单码；URL 和其他车辆 ID 会被拒绝。
            </p>
            <button
              type="submit"
              className="ed-button ed-secondary"
              disabled={!code.trim()}
            >
              识别输入码
            </button>
          </form>
          {error && (
            <p className="ed-warning" id={`${id}-error`} role="alert">
              {error}
            </p>
          )}
        </section>
      )}
      {recognized && spot && (
        <>
          <details className="ed-intent-controls">
            <summary>样例意图状态 · 可关闭或模拟到期</summary>
            <p>
              只影响此演示的社交提交和确认，不关闭资源或挪车工具许可；不是实时车主状态。
            </p>
            <div className="ed-pair">
              {(["open", "closed", "expired"] as const).map(value => (
                <button
                  type="button"
                  key={value}
                  className="ed-button ed-secondary"
                  disabled={!asSelf}
                  aria-pressed={intent === value}
                  onClick={() => {
                    setIntent(value);
                    setConsent(false);
                  }}
                >
                  {
                    {
                      open: "演练开放",
                      closed: "关闭意图",
                      expired: "模拟意图到期",
                    }[value]
                  }
                </button>
              ))}
            </div>
          </details>
          <div
            className={`ed-intent ${intent !== "open" ? "ed-intent-off" : ""}`}
            role="status"
          >
            <MessageCircle size={18} aria-hidden="true" />
            <div>
              <b>
                {intent === "open"
                  ? "欢迎问问这张贴膜"
                  : intent === "expired"
                    ? "样例开放意图已到期"
                    : "样例开放意图已关闭"}
              </b>
              <p>
                {intent === "open"
                  ? "明确的示例开放意图：只聊贴膜，可接受，也可拒绝。"
                  : "可重看卡片和已提交记录；不新增社交提交，不影响独立工具或资源。"}
              </p>
            </div>
          </div>
          {phase === "card" && (
            <>
              <UnifiedCard card={spot.card} audience="nearby" state={state} />
              <p className="ed-muted">
                合卡只使用该样例现有的公开范围，不借用“本人”视角，不读取你的私有资料。
              </p>
              <button
                type="button"
                className="ed-button ed-primary"
                disabled={!asSelf}
                onClick={() => setPhase("appreciate")}
              >
                留下一个具体欣赏 <Heart size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {phase === "appreciate" && (
            <section className="ed-panel" aria-label="具体欣赏与边界回应">
              <h2>说一个具体的喜欢，不给车辆打分</h2>
              <p>
                选好只是草稿。本人明确提交后，才成为发给 camp-host
                的独立聊天请求。
              </p>
              {!appreciation && (
                <>
                  <div
                    className="ed-choices"
                    role="group"
                    aria-label="选择具体欣赏"
                  >
                    {appreciationTopics.map(topic => (
                      <button
                        type="button"
                        key={topic}
                        className="ed-button ed-secondary"
                        disabled={!socialOpen}
                        aria-pressed={reason === topic}
                        onClick={() => setReason(topic)}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="ed-button ed-primary"
                    disabled={!socialOpen}
                    onClick={() => {
                      if (!run({ type: "submit", topic: reason }))
                        notify(
                          "未重复创建请求；请先关闭这张车卡已有的聊天事项，或核对公开意图。"
                        );
                    }}
                  >
                    本人确认提交：{reason}{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </>
              )}
              {requestPanel(appreciation)}
              {appreciation && asSelf && (
                <button
                  type="button"
                  className="ed-button ed-secondary"
                  onClick={() => {
                    if (["submitted", "accepted"].includes(appreciation.status))
                      run({ type: "close-topic", id: appreciation.id });
                    setPhase("invite");
                  }}
                >
                  {["declined", "resolved"].includes(appreciation.status)
                    ? "贴膜话题到这里，查看露营邀约"
                    : "本人关闭贴膜话题，再查看露营邀约"}
                  <Tent size={16} aria-hidden="true" />
                </button>
              )}
              <p className="ed-muted">
                关闭是明确结束这个临时话题，不等于对方接受。原记录保留，之后的同行申请是另一条请求。
              </p>
            </section>
          )}
          {phase === "invite" && (
            <section className="ed-panel" aria-label="露营邀约与独立同行申请">
              <span className="ed-kicker">
                车主原有的露营邀约 · 上海市公共活动示例
              </span>
              {activity ? (
                <>
                  <h2>{activity.title}</h2>
                  <dl className="ed-facts">
                    <div>
                      <dt>公共集合点</dt>
                      <dd>{activity.place}</dd>
                    </div>
                    <div>
                      <dt>时间</dt>
                      <dd>
                        {activity.time} · {activity.duration}
                      </dd>
                    </div>
                    <div>
                      <dt>条件</dt>
                      <dd>{activity.condition}</dd>
                    </div>
                    <div>
                      <dt>样例名额</dt>
                      <dd>
                        {memberCount(state, activity)} / {activity.capacity} 人
                      </dd>
                    </div>
                  </dl>
                  <p>
                    原 camp 场次，发起人接收端为 camp-host
                    样例。各自到达，不撮合搭车；真实场地开放和名额仍需核对。
                  </p>
                  {!application && !joined && !ended && (
                    <button
                      type="button"
                      className="ed-button ed-primary"
                      disabled={!socialOpen || !canJoin(state, "camp", 1)}
                      onClick={() => {
                        if (
                          !run({
                            type: "submit",
                            topic: encounterApplicationTopic,
                          })
                        )
                          notify(
                            "同行申请未提交：先结束贴膜话题，或核对已有请求与活动状态。"
                          );
                      }}
                    >
                      本人确认提交独立同行申请{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                  <p className="ed-muted">
                    申请同行不占名额，不自动报名；演练发起人明确接受后，还需返回本人确认参加。
                  </p>
                  {requestPanel(application, true)}
                  {joined && (
                    <button
                      type="button"
                      className="ed-button ed-primary"
                      disabled={!asSelf}
                      onClick={() => setPhase(ended ? "done" : "participate")}
                    >
                      查看我的参与状态
                    </button>
                  )}
                  {application?.status === "declined" && asSelf && (
                    <button
                      type="button"
                      className="ed-button ed-secondary"
                      onClick={finish}
                    >
                      尊重拒绝，到这里就好
                    </button>
                  )}
                </>
              ) : (
                <p role="status">原露营场次不存在，不创建替代活动或报名。</p>
              )}
            </section>
          )}
          {phase === "participate" && (
            <section className="ed-panel ed-result" aria-label="本人参与状态">
              <CircleCheck size={35} aria-hidden="true" />
              <h2>{joined ? "本人已确认演示参加" : "当前没有报名"}</h2>
              <p>{activity?.title} · 上海市公共活动示例</p>
              <p>
                申请、接受与本人报名是三次不同选择。没有真实预订，不公开私人资料，不自动加好友。
              </p>
              {joined && !ended && (
                <button
                  type="button"
                  className="ed-button ed-primary"
                  disabled={!asSelf}
                  onClick={finish}
                >
                  模拟参与结束 · 不加好友
                </button>
              )}
              {joined && (
                <button
                  type="button"
                  className="ed-button ed-secondary"
                  disabled={!asSelf}
                  onClick={() => {
                    if (run({ type: "leave" })) {
                      setConsent(false);
                      setPhase("invite");
                      notify("已取消演示报名；不影响原有联系许可");
                    }
                  }}
                >
                  取消本场演示报名
                </button>
              )}
            </section>
          )}
          {phase === "done" && (
            <section
              className="ed-panel ed-result"
              aria-label="相遇结束后的边界"
            >
              <CircleCheck size={35} aria-hidden="true" />
              <h2>到这里就好，也是完整的相遇。</h2>
              <p>
                {ended
                  ? "本场演示参与已结束。"
                  : joined
                    ? "本次话题已结束；原有演示报名保留，可在参与状态中取消。"
                    : "本次演示已结束，没有自动报名。"}
              </p>
              <p>
                结束不等于加好友。联系许可、credits
                和资料公开范围未因此变化；不公开手机号、私密昵称或实时位置。
              </p>
              {appreciation && (
                <p className="ed-muted">
                  贴膜请求：{encounterRequestLabel(appreciation)}
                </p>
              )}
              {application && (
                <p className="ed-muted">
                  同行申请：{encounterRequestLabel(application)}
                </p>
              )}
              <button
                type="button"
                className="ed-button ed-secondary"
                onClick={() => setPhase("card")}
              >
                重看公开合卡 · 不重复提交
              </button>
              {joined && (
                <button
                  type="button"
                  className="ed-button ed-secondary"
                  disabled={!asSelf}
                  onClick={() => setPhase("participate")}
                >
                  查看参与 / 取消报名
                </button>
              )}
            </section>
          )}
          <footer className="ed-footer">
            {phase !== "card" && (
              <button
                type="button"
                className="ed-text-button"
                onClick={() => setPhase("card")}
              >
                重看公开合卡
              </button>
            )}
            {appreciation && phase !== "appreciate" && (
              <button
                type="button"
                className="ed-text-button"
                onClick={() => setPhase("appreciate")}
              >
                重看贴膜请求
              </button>
            )}
            {application && phase !== "invite" && (
              <button
                type="button"
                className="ed-text-button"
                onClick={() => setPhase("invite")}
              >
                重看同行申请
              </button>
            )}
            {phase !== "done" && (
              <button
                type="button"
                className="ed-text-button"
                disabled={!asSelf}
                onClick={finish}
              >
                结束本次相遇，不继续联系
              </button>
            )}
          </footer>
        </>
      )}
      <p className="ed-privacy">
        这是可关闭的次级演示，不要求公开本人车卡。寻求帮助、资源与独立挪车仍从底部原入口使用。
      </p>
    </section>
  );
}
