import { useId, useRef, useState } from "react";
import {
  ArrowRight,
  HeartHandshake,
  LockKeyhole,
  Tent,
  UserRound,
} from "lucide-react";
import type { Action, DemoProps, DemoState } from "./model";
import { getActivity, reducer } from "./model";
import {
  getResourceAvailability,
  getSpot,
  receiverFor,
  reduceNearAction,
  type NearAction,
  type NearRequest,
} from "./nearby";
import {
  getVisibleResources,
  ordinaryToolCategories,
  resourceCatalog,
} from "./resource-catalog";
import {
  communityLocked,
  getOrdinaryRequestResource,
  getOwnContributionSummary,
  isConfirmedOrdinaryRequest,
  reduceCommunityAction,
  type CommunityAction,
  type CommunityReview,
} from "./community";
import UnifiedCard, { getUnifiedCardVisibility } from "./UnifiedCard";
import ContributionSummary from "./ContributionSummary";
import "./cards.css";
import "./community.css";

export const gratitudeTarget = "camp-host";
export type GratitudeDemoProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
>;
export type GratitudeCommand =
  | { type: "request"; resourceId: string }
  | { type: "role"; actor: "self" | "camp-host"; requestId?: string }
  | {
      type: "progress";
      requestId: string;
      status: "accepted" | "declined" | "ready" | "resolved";
    }
  | { type: "return"; requestId: string; stage: "return-declared" | "returned" }
  | {
      type: "outcome";
      requestId: string;
      result: "resolved" | "unresolved" | "unknown";
    }
  | { type: "thank"; requestId: string; text: string; giftCredit: boolean }
  | { type: "publish"; visible: boolean; consent?: boolean }
  | {
      type: "review";
      requestId: string;
      status: CommunityReview["status"];
      issue: CommunityReview["issue"];
    }
  | { type: "activity" };

export function findGratitudeRequest(state: DemoState, resourceId: string) {
  return state.nearRequests.findLast(
    request =>
      request.resourceId === resourceId &&
      request.target === gratitudeTarget &&
      request.sender === "self" &&
      request.status !== "declined" &&
      Boolean(getOrdinaryRequestResource(state, request))
  );
}
const demoRequest = (state: DemoState, id: string) =>
  state.nearRequests.find(
    request =>
      request.id === id &&
      request.target === gratitudeTarget &&
      request.sender === "self" &&
      Boolean(getOrdinaryRequestResource(state, request))
  );

/** Every click emits one existing transition, never a pre-completed request patch. */
export function gratitudeActions(
  state: DemoState,
  command: GratitudeCommand
): Action[] {
  if (communityLocked(state)) return [];
  if (command.type === "role") {
    if (command.actor === "self")
      return state.inboxAs === "self"
        ? []
        : [{ type: "patch", data: { inboxAs: "self" } }];
    if (!command.requestId || !demoRequest(state, command.requestId)) return [];
    return state.inboxAs === gratitudeTarget
      ? []
      : [{ type: "patch", data: { inboxAs: gratitudeTarget } }];
  }
  const near = (action: NearAction): Action[] =>
    reduceNearAction(state, action) === state ? [] : [action];
  const community = (action: CommunityAction): Action[] =>
    reduceCommunityAction(state, action) === state ? [] : [action];
  if (command.type === "request") {
    const item = getVisibleResources(state).find(
      resource =>
        resource.id === command.resourceId &&
        resource.target === gratitudeTarget &&
        ordinaryToolCategories.includes(resource.category)
    );
    if (
      state.inboxAs !== "self" ||
      !item ||
      findGratitudeRequest(state, item.id) ||
      getResourceAvailability(state, item.id, item.quantity, item.returnable) <
        1
    )
      return [];
    return near({
      type: "near-request",
      target: item.target,
      kind: "resource",
      topic: `普通工具借用演练 · ${item.title} · 先核对适配，不承诺维修`,
      resourceId: item.id,
      resourceStock: item.quantity,
      resourceUnits: 1,
      returnable: item.returnable,
      assistance: "borrow",
      returnPlan: "演练约定：使用结束后，当面交回并由持有人核对确认",
    });
  }
  if (command.type === "publish") {
    if (state.inboxAs !== gratitudeTarget) return [];
    return community({
      type: "community-publish",
      actor: gratitudeTarget,
      visible: command.visible,
      consent: command.consent,
    });
  }
  if (command.type === "activity") {
    if (
      state.inboxAs !== "self" ||
      !state.community.published[gratitudeTarget] ||
      !getActivity(state, "camp")
    )
      return [];
    return [{ type: "patch", data: { selected: "camp" } }];
  }
  const request = demoRequest(state, command.requestId);
  if (!request) return [];
  if (command.type === "progress") {
    const actor =
      command.status === "resolved"
        ? request.sender
        : receiverFor(state, request);
    if (state.inboxAs !== actor) return [];
    return near({
      type: "near-progress",
      id: request.id,
      actor,
      status: command.status,
    });
  }
  if (command.type === "return") {
    const actor =
      command.stage === "return-declared"
        ? request.sender
        : receiverFor(state, request);
    if (state.inboxAs !== actor) return [];
    return near({
      type: "near-return",
      id: request.id,
      actor,
      stage: command.stage,
    });
  }
  if (command.type === "outcome") {
    if (state.inboxAs !== request.sender) return [];
    return near({
      type: "near-outcome",
      id: request.id,
      actor: request.sender,
      result: command.result,
    });
  }
  if (command.type === "thank")
    return community({
      type: "community-thank",
      requestId: request.id,
      actor: state.inboxAs,
      text: command.text,
      giftCredit: command.giftCredit,
    });
  if (command.type === "review")
    return community({
      type: "community-review",
      requestId: request.id,
      actor: state.inboxAs,
      status: command.status,
      issue: command.issue,
    });
  return [];
}

function progressStep(
  request: NearRequest | undefined,
  thanked: boolean,
  published: boolean
) {
  if (!request) return 0;
  if (["submitted", "accepted", "ready"].includes(request.status)) return 1;
  if (request.loanState !== "returned") return 2;
  if (!thanked) return 3;
  return published ? 5 : 4;
}
const stepNames = [
  "借工具",
  "核对交付",
  "确认归还",
  "自愿感谢",
  "同意展示",
  "看看邀约",
];

export default function GratitudeDemo({
  state,
  dispatch,
  notify,
  setPhonePage,
}: GratitudeDemoProps) {
  const id = useId();
  const tools = getVisibleResources(state).filter(
    item =>
      item.target === gratitudeTarget &&
      ordinaryToolCategories.includes(item.category)
  );
  const [resourceId, setResourceId] = useState(
    () =>
      state.nearRequests.findLast(
        request =>
          request.target === gratitudeTarget &&
          request.sender === "self" &&
          request.status !== "declined" &&
          Boolean(getOrdinaryRequestResource(state, request))
      )?.resourceId ?? "camp-host-pump"
  );
  const [text, setText] = useState("");
  const [giftCredit, setGiftCredit] = useState(false);
  const [consent, setConsent] = useState(false);
  const [reviewIssue, setReviewIssue] =
    useState<CommunityReview["issue"]>("handoff");
  const stateRef = useRef(state);
  stateRef.current = state;
  const request = findGratitudeRequest(state, resourceId);
  const item =
    tools.find(tool => tool.id === resourceId) ??
    resourceCatalog.find(tool => tool.id === resourceId);
  const thanks =
    request &&
    state.community.thanks.find(record => record.requestId === request.id);
  const published = state.community.published[gratitudeTarget] === true;
  const step = progressStep(request, Boolean(thanks), published);
  const asSelf = state.inboxAs === "self";
  const asProvider = state.inboxAs === gratitudeTarget;
  const confirmed = Boolean(
    request && isConfirmedOrdinaryRequest(state, request)
  );
  const ownSummary = getOwnContributionSummary(state, state.inboxAs);
  const spot = getSpot(state, gratitudeTarget);
  const visibleCard =
    spot && getUnifiedCardVisibility({ card: spot.card, audience: "nearby" });
  const activity = getActivity(state, "camp");
  const run = (command: GratitudeCommand) => {
    const actions = gratitudeActions(stateRef.current, command);
    for (const action of actions) {
      stateRef.current = reducer(stateRef.current, action);
      dispatch(action);
    }
    return actions.length > 0;
  };
  const changeRole = (actor: "self" | "camp-host") => {
    setConsent(false);
    setGiftCredit(false);
    run({ type: "role", actor, requestId: request?.id });
  };
  if (communityLocked(state))
    return (
      <section
        className="community-demo community-panel"
        aria-label="互助感谢演练已锁止"
      >
        <LockKeyhole size={28} aria-hidden="true" />
        <h2>安全驻车并主动恢复后，再演练感谢</h2>
        <p>
          不论是否绑定，本演练都不在驾驶、未知或待恢复时提交借还、感谢或公开同意；原绑定规则不改变。
        </p>
      </section>
    );
  return (
    <section className="community-demo" aria-label="互助与事后感谢演练">
      <header className="community-hero">
        <span className="community-kicker">所有人物与操作均为本地演练</span>
        <HeartHandshake size={28} aria-hidden="true" />
        <h1>
          一件借来的工具，
          <br />
          一句具体的谢谢。
        </h1>
        <p>
          工具交接、归还、问题结果各记一件事。没有真实通知或真人回复，不自动交友、报名或开放资源。
        </p>
      </header>
      <ol className="community-steps" aria-label="互助感谢进度">
        {stepNames.map((name, index) => (
          <li key={name} aria-current={step === index ? "step" : undefined}>
            <span>{index + 1}</span>
            {name}
          </li>
        ))}
      </ol>
      <aside className="community-role" aria-label="当前演练角色">
        <UserRound size={18} aria-hidden="true" />
        <div>
          <b>
            {asSelf
              ? "当前：本人请求者"
              : asProvider
                ? "当前：阿岚 / camp-host 提供者演练"
                : "当前：其他演练角色"}
          </b>
          <p>切换只改变本地接收角色，不代表真人授权；每一步都要手动操作。</p>
        </div>
        {!asSelf && (
          <button type="button" onClick={() => changeRole("self")}>
            返回本人视角
          </button>
        )}
      </aside>
      <section
        className="community-panel"
        aria-label="选择真实目录中的普通工具"
      >
        <span className="community-kicker">01 / 从目录选，不从积分选</span>
        <h2>向阿岚借一件普通工具</h2>
        <label htmlFor={`${id}-tool`}>
          camp-host 的公开工具登记（虚构样例）
        </label>
        <select
          id={`${id}-tool`}
          value={resourceId}
          disabled={!asSelf}
          onChange={event => {
            setResourceId(event.target.value);
            setText("");
            setGiftCredit(false);
            setConsent(false);
          }}
        >
          {tools.map(tool => (
            <option key={tool.id} value={tool.id}>
              {tool.title} · 可请求余量{" "}
              {getResourceAvailability(
                state,
                tool.id,
                tool.quantity,
                tool.returnable
              )}
            </option>
          ))}
          {!tools.some(tool => tool.id === resourceId) && (
            <option value={resourceId}>当前范围没有此工具公开登记</option>
          )}
        </select>
        {item && (
          <>
            <p>{item.condition}</p>
            <p className="community-muted">{item.safety}</p>
          </>
        )}
        {!request && (
          <button
            type="button"
            className="community-primary"
            disabled={
              !asSelf ||
              !tools.some(tool => tool.id === resourceId) ||
              !item ||
              getResourceAvailability(
                state,
                item.id,
                item.quantity,
                item.returnable
              ) < 1
            }
            onClick={() => {
              if (!run({ type: "request", resourceId }))
                notify("未新增：先核对已有请求、可用余量与对应公开登记。");
            }}
          >
            本人提交借用请求 <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
        {request && (
          <p className="community-muted">
            复用本人的这一条工具请求，不重建已发生的借还记录。
          </p>
        )}
      </section>
      {request && (
        <section className="community-panel" aria-label="逐步借还记录">
          <span className="community-kicker">02 / 每一步分别核对</span>
          <h2>{item?.title} · 交接与归还</h2>
          <dl className="community-facts">
            <div>
              <dt>交付</dt>
              <dd>
                {confirmed
                  ? "本人已确认收到工具"
                  : request.status === "ready"
                    ? "提供者确认可取，尚未交付"
                    : request.status === "accepted"
                      ? "提供者接受，尚未确认可取"
                      : "请求已提交，等待演练接收人"}
              </dd>
            </div>
            <div>
              <dt>归还</dt>
              <dd>
                {request.loanState === "returned"
                  ? "持有人已确认归还"
                  : request.loanState === "return-declared"
                    ? "本人已声明归还，待持有人核对"
                    : request.loanState === "out"
                      ? "借出中"
                      : "尚未借出"}
              </dd>
            </div>
            <div>
              <dt>问题结果</dt>
              <dd>
                {request.problemResult === "resolved"
                  ? "请求者确认问题解决"
                  : request.problemResult === "unresolved"
                    ? "请求者记录仍未解决"
                    : "未知 / 未确认，不由收到工具推断"}
              </dd>
            </div>
          </dl>
          {asSelf &&
            ["submitted", "accepted", "ready"].includes(request.status) && (
              <button type="button" onClick={() => changeRole("camp-host")}>
                显式切到 camp-host 接收端演练
              </button>
            )}
          {asProvider && request.status === "submitted" && (
            <div className="community-button-pair">
              <button
                type="button"
                className="community-primary"
                onClick={() =>
                  run({
                    type: "progress",
                    requestId: request.id,
                    status: "accepted",
                  })
                }
              >
                提供者演练：接受借用
              </button>
              <button
                type="button"
                onClick={() =>
                  run({
                    type: "progress",
                    requestId: request.id,
                    status: "declined",
                  })
                }
              >
                提供者演练：暂不接受
              </button>
            </div>
          )}
          {asProvider && request.status === "accepted" && (
            <button
              type="button"
              className="community-primary"
              onClick={() =>
                run({
                  type: "progress",
                  requestId: request.id,
                  status: "ready",
                })
              }
            >
              提供者演练：适配与设备核对后确认可取
            </button>
          )}
          {asSelf && request.status === "ready" && (
            <button
              type="button"
              className="community-primary"
              onClick={() =>
                run({
                  type: "progress",
                  requestId: request.id,
                  status: "resolved",
                })
              }
            >
              本人核对并确认收到工具（不代表问题解决）
            </button>
          )}
          {asProvider && ["ready", "resolved"].includes(request.status) && (
            <p className="community-muted">
              需要本人操作时，请点上方「返回本人视角」。不会替本人确认交付或问题结果。
            </p>
          )}
          {confirmed && asSelf && (
            <fieldset className="community-outcome">
              <legend>独立记录问题结果（可保留未知）</legend>
              <div className="community-button-pair">
                {(["unknown", "unresolved", "resolved"] as const).map(
                  result => (
                    <button
                      key={result}
                      type="button"
                      aria-pressed={request.problemResult === result}
                      onClick={() =>
                        run({ type: "outcome", requestId: request.id, result })
                      }
                    >
                      {
                        {
                          unknown: "尚未确认",
                          unresolved: "仍未解决",
                          resolved: "本人核实已解决",
                        }[result]
                      }
                    </button>
                  )
                )}
              </div>
            </fieldset>
          )}
          {asSelf && request.loanState === "out" && (
            <button
              type="button"
              className="community-primary"
              onClick={() =>
                run({
                  type: "return",
                  requestId: request.id,
                  stage: "return-declared",
                })
              }
            >
              本人发起归还声明
            </button>
          )}
          {asSelf && request.loanState === "return-declared" && (
            <button type="button" onClick={() => changeRole("camp-host")}>
              显式切到持有人，核对归还
            </button>
          )}
          {asProvider && request.loanState === "return-declared" && (
            <button
              type="button"
              className="community-primary"
              onClick={() =>
                run({
                  type: "return",
                  requestId: request.id,
                  stage: "returned",
                })
              }
            >
              提供者演练：当面核对并确认归还
            </button>
          )}
        </section>
      )}
      {request && confirmed && (
        <section className="community-panel" aria-label="自愿事后感谢">
          <span className="community-kicker">
            03 / 免费写谢谢，赠点不是条件
          </span>
          <h2>感谢的是这一件具体的事</h2>
          {thanks ? (
            <>
              <p role="status">这一事项已感谢，不重复提交或扣点。</p>
              {(asSelf || asProvider) && <blockquote>{thanks.text}</blockquote>}
              <p className="community-muted">
                {thanks.counted
                  ? "同一对账号第一条有效感谢计入摘要。"
                  : "同一对账号后续感谢保留内容，不再累加有效感谢。"}
                {thanks.giftCredit
                  ? "本次明确选择赠出 1 非现金 credit。"
                  : "只写文字，本次没有赠点。"}
              </p>
            </>
          ) : asSelf ? (
            <form
              onSubmit={event => {
                event.preventDefault();
                if (
                  run({
                    type: "thank",
                    requestId: request.id,
                    text,
                    giftCredit,
                  })
                ) {
                  setText("");
                  setGiftCredit(false);
                  notify("本地感谢已保存；不换取帮助、优先权或信任等级。");
                } else
                  notify(
                    "暂未保存：请核对角色、交付、待核对记录或赠点限制；可取消赠点后只写文字。"
                  );
              }}
            >
              <label htmlFor={`${id}-thanks`}>
                写一句具体感谢（仅当事演练角色查看原文）
              </label>
              <textarea
                id={`${id}-thanks`}
                maxLength={120}
                value={text}
                onChange={event => setText(event.target.value)}
                placeholder="例如：谢谢借我气泵，也一起核对了气嘴。请勿写姓名、位置或敏感信息。"
              />
              <label className="community-check">
                <input
                  type="checkbox"
                  checked={giftCredit}
                  disabled={
                    state.credits < 1 ||
                    state.community.thanks.some(
                      record =>
                        record.sender === "self" &&
                        record.receiver === gratitudeTarget &&
                        record.giftCredit
                    )
                  }
                  onChange={event => setGiftCredit(event.target.checked)}
                />
                <span>
                  我自愿另赠 1 非现金
                  credit（同一对账号最多一次）；不勾选就是免费文字感谢。
                </span>
              </label>
              <p className="community-muted">
                公开时仅显示工具名称组成的匿名短句，不公开这段原文。感谢不等于公开同意，不要求付费换资源或信任。
              </p>
              <button
                type="submit"
                className="community-primary"
                disabled={!text.trim()}
              >
                本人提交{giftCredit ? "感谢并赠 1 credit" : "免费文字感谢"}
              </button>
            </form>
          ) : (
            <p>请显式返回本人后再填写。提供者不能替请求者感谢自己。</p>
          )}
        </section>
      )}
      {(asSelf || asProvider) && (
        <details
          className="community-correction"
          aria-label="事后感谢独立赠点流水"
        >
          <summary>事后感谢赠点流水 · 与消费 / 原有赠点分开</summary>
          <p>
            只列绑定已确认工具请求且本人明确勾选的赠点；文字感谢不扣点。同一事项不可重复，同一对账号最多赠一次。
          </p>
          {state.community.thanks.filter(
            record =>
              record.giftCredit &&
              (record.sender === state.inboxAs ||
                record.receiver === state.inboxAs)
          ).length ? (
            state.community.thanks
              .filter(
                record =>
                  record.giftCredit &&
                  (record.sender === state.inboxAs ||
                    record.receiver === state.inboxAs)
              )
              .map(record => (
                <p key={record.requestId}>
                  {record.requestId} · 本人请求者 →{" "}
                  {record.receiver === gratitudeTarget
                    ? "阿岚 / camp-host（演练）"
                    : "该工具对应提供者（演练）"}{" "}
                  · 1 非现金 credit · 已记一次
                </p>
              ))
          ) : (
            <p>暂无事后感谢赠点；免费文字感谢不产生支出。</p>
          )}
        </details>
      )}
      {request && thanks && (
        <section className="community-panel" aria-label="单独同意公开摘要">
          <span className="community-kicker">04 / 提供者单独决定</span>
          <h2>让这一段经历，成为相处的线索</h2>
          <p>不联动车卡、人卡、位置或资源权限；撤下只隐藏摘要，不删除历史。</p>
          {asSelf && (
            <button type="button" onClick={() => changeRole("camp-host")}>
              显式切到阿岚，决定是否展示摘要
            </button>
          )}
          {asProvider && (
            <>
              {ownSummary && (
                <p>
                  当前提供者私下核对：工具交接 {ownSummary.handoffs}{" "}
                  次，问题解决 {ownSummary.resolved} 次，有效感谢{" "}
                  {ownSummary.thanks} 条。
                </p>
              )}
              {!published && (
                <>
                  <label className="community-check">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={event => setConsent(event.target.checked)}
                    />
                    <span>
                      作为 camp-host
                      演练角色，我明确同意展示匿名普通工具摘要；这不代表真人授权。
                    </span>
                  </label>
                  <button
                    type="button"
                    className="community-primary"
                    disabled={!consent}
                    onClick={() => {
                      if (run({ type: "publish", visible: true, consent }))
                        setConsent(false);
                    }}
                  >
                    提供者演练：同意展示摘要
                  </button>
                </>
              )}
              {published && (
                <button
                  type="button"
                  onClick={() => run({ type: "publish", visible: false })}
                >
                  撤下公开摘要，保留历史
                </button>
              )}
            </>
          )}
        </section>
      )}
      {published &&
        visibleCard?.carVisible &&
        visibleCard.personVisible &&
        spot && (
          <section
            className="community-public-preview"
            aria-label="提供者的公开卡与既有邀约"
          >
            <h2>同一个阿岚，原有的露营邀约</h2>
            <UnifiedCard card={spot.card} audience="nearby" compact />
            <ContributionSummary
              state={state}
              actor={gratitudeTarget}
              audience="nearby"
            />
            {activity && (
              <article className="community-invitation">
                <Tent size={24} aria-hidden="true" />
                <span className="community-kicker">
                  既有 camp 场次 · 发起人阿岚（示例）
                </span>
                <h3>{activity.title}</h3>
                <p>
                  {activity.time} · {activity.duration}
                </p>
                <p>{activity.condition}</p>
                <p className="community-muted">
                  公共场地、小规模、可退出；贡献不能替代活动安全安排。新用户没有贡献也可以申请。
                </p>
                <button
                  type="button"
                  className="community-primary"
                  disabled={!asSelf}
                  onClick={() => {
                    if (run({ type: "activity" })) setPhonePage("detail");
                  }}
                >
                  本人打开原露营详情 <ArrowRight size={15} aria-hidden="true" />
                </button>
                {!asSelf && (
                  <p className="community-muted">
                    先显式返回本人，再浏览详情。不会自动报名、加好友或申请资源。
                  </p>
                )}
              </article>
            )}
          </section>
        )}
      {request && confirmed && (asSelf || asProvider) && (
        <details className="community-correction">
          <summary>待核对 / 记录纠错</summary>
          <p>
            双方都可标记本次记录。标记后不当已确认贡献，也不会扣分、删除感谢或恢复库存。此处不冒充人工审核已处理。
          </p>
          <label htmlFor={`${id}-issue`}>需要核对哪一项</label>
          <select
            id={`${id}-issue`}
            value={reviewIssue}
            onChange={event =>
              setReviewIssue(event.target.value as CommunityReview["issue"])
            }
          >
            <option value="handoff">工具交付</option>
            <option value="return">归还确认</option>
            <option value="outcome">问题结果</option>
            <option value="thanks">感谢记录</option>
          </select>
          <div className="community-button-pair">
            <button
              type="button"
              onClick={() =>
                run({
                  type: "review",
                  requestId: request.id,
                  status: "pending",
                  issue: reviewIssue,
                })
              }
            >
              标记待核对
            </button>
            <button
              type="button"
              onClick={() =>
                run({
                  type: "review",
                  requestId: request.id,
                  status: "disputed",
                  issue: reviewIssue,
                })
              }
            >
              提交争议 / 纠错标记
            </button>
          </div>
          {state.community.reviews.some(
            review => review.requestId === request.id
          ) && (
            <p role="status">
              已保留待核对 / 争议标记；摘要暂不将此项当作已确认贡献。
            </p>
          )}
        </details>
      )}
      <footer className="community-footer">
        仅普通工具，不展示医疗与紧急求助历史。消费订单、credits 余额、原有
        near-gift
        都不生成贡献。记录不是安全或资质认证，任何人都不需要先积累贡献才能参加活动。
      </footer>
    </section>
  );
}
