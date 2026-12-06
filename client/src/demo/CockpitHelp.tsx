import { useEffect, useState } from "react";
import {
  ArrowRight,
  BatteryCharging,
  Gauge,
  MapPin,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { canSee } from "./cards";
import CarActions, { type CarActionsProps } from "./CarActions";
import CockpitCenter from "./CockpitCenter";
import { nearbyScopes, scopeCaption } from "./geo";
import { locked, type DemoProps, type DemoState } from "./model";
import {
  getResourceAvailability,
  getSpot,
  requestStatusLabel,
  type NearRequest,
} from "./nearby";
import {
  getVisibleResources,
  ordinaryToolCategories,
  resourceCatalog,
  type ResourceEntry,
} from "./resource-catalog";
import "./cockpit-help.css";

export type CockpitProblem = "battery" | "tire" | "tools";
type HelpView = "find" | "outgoing" | "inbox";
type Selection =
  | { source: "resource"; resourceId: string; place: string }
  | { source: "request"; requestId: string };
type Props = Pick<DemoProps, "state" | "dispatch" | "notify" | "setPhonePage">;
const problems = [
  {
    id: "battery",
    label: "电瓶亏电",
    icon: BatteryCharging,
    note: "先核对12V启动适配，不混用220V供电，不承诺启动成功。",
  },
  {
    id: "tire",
    label: "轮胎问题",
    icon: Gauge,
    note: "先核对轮胎状况、备胎与工具组合，借到工具不等于修复轮胎。",
  },
  {
    id: "tools",
    label: "缺工具",
    icon: Wrench,
    note: "选具体工具与提供者，再确认只借工具、带到车旁或到场协助。",
  },
] as const;

/** The same public directory and need filters as the phone; no private equipment inference. */
export function getCockpitProblemResources(
  state: DemoState,
  problem: CockpitProblem
) {
  return getVisibleResources(state).filter(resource =>
    problem === "battery"
      ? resource.category === "jumpstarter"
      : problem === "tire"
        ? resource.category === "pump" || resource.category === "jack"
        : ordinaryToolCategories.includes(resource.category)
  );
}

/** Exact provider and registration binding for the shared sender-side form. */
export function cockpitResourceActionProps(
  resource: ResourceEntry
): Pick<
  CarActionsProps,
  | "cardId"
  | "resourceId"
  | "resourceQuantity"
  | "returnable"
  | "assistanceOptions"
  | "resourceName"
  | "initialKind"
  | "compact"
> {
  return {
    cardId: resource.target,
    resourceId: resource.id,
    resourceQuantity: resource.quantity,
    returnable: resource.returnable,
    assistanceOptions: resource.assistanceOptions,
    resourceName: `${resource.title}，样例登记 ${resource.quantity}${resource.unit}（${resource.requestScope}）`,
    initialKind: "resource",
    compact: true,
  };
}

export default function CockpitHelp({
  state,
  dispatch,
  notify,
  setPhonePage,
}: Props) {
  const [view, setView] = useState<HelpView>("find");
  const [problem, setProblem] = useState<CockpitProblem>("battery");
  const [limit, setLimit] = useState(3);
  const [selection, setSelection] = useState<Selection | null>(null);
  const isLocked = locked(state, "cockpit");
  const resources = getCockpitProblemResources(state, problem);
  const visible = getVisibleResources(state);
  const outgoing = state.nearRequests.filter(
    request => request.sender === "self" && request.kind === "resource"
  );
  const currentProblem = problems.find(item => item.id === problem)!;
  useEffect(() => {
    setSelection(null);
    setLimit(3);
  }, [state.place, problem, isLocked]);

  // No resource details, form or receiver controls survive driver lock / pending resume.
  if (isLocked) return null;
  const publicSpot = (target: string) => {
    const spot = getSpot(state, target);
    return spot && canSee(spot.card.carVisibility, "nearby", false)
      ? spot
      : undefined;
  };
  const provider = (target: string) =>
    publicSpot(target)?.card.carAlias || "对应资源持有人";
  const location = (target: string) => {
    const spot = publicSpot(target);
    return spot?.locationPublic
      ? `${spot.place} · ${spot.zone}`
      : "区位未公开，请当次核对";
  };
  const showView = (next: HelpView) => {
    if (isLocked) return;
    setView(next);
    setSelection(null);
  };
  const inline = (
    resource: ResourceEntry | undefined,
    request?: NearRequest
  ) => {
    const target = request?.target ?? resource?.target;
    if (!target) return null;
    const canStart =
      resource &&
      visible.some(item => item.id === resource.id && item.target === target);
    if (!request && !canStart) return null;
    const props = resource
      ? cockpitResourceActionProps(resource)
      : { cardId: target, compact: true, initialKind: "resource" as const };
    return (
      <div
        className={`cph-inline ${request && !canStart ? "cph-history-only" : ""}`}
        data-resource-id={resource?.id}
      >
        <div className="cph-inline-heading">
          <div>
            <b>{request ? "继续我的求助" : "联系提供者 · 核对与提交"}</b>
            <p>
              {provider(target)} · {location(target)}
            </p>
          </div>
          <button aria-label="收起求助表单" onClick={() => setSelection(null)}>
            <X size={16} />
          </button>
        </div>
        {resource && !request && (
          <p className="cph-note">
            {resource.condition}。{resource.safety}
          </p>
        )}
        {request && !canStart && (
          <p className="cph-note">
            本条不在当前公开查询范围内，保留已有交接记录，不发起新请求。可在手机接续历史事项。
          </p>
        )}
        <CarActions
          key={`${target}-${resource?.id ?? "legacy"}-${request?.id ?? "new"}`}
          {...props}
          resourceQuantity={request?.resourceStock ?? props.resourceQuantity}
          returnable={request?.returnable ?? props.returnable}
          state={state}
          dispatch={action => {
            if (locked(state, "cockpit")) return;
            // History remains readable across scopes; starting again still requires the current directory.
            if (action.type === "near-request" && !canStart) return;
            dispatch(action);
          }}
          notify={notify}
        />
      </div>
    );
  };

  return (
    <section className="cph" aria-label="中控具体问题求助">
      <div className="cockpit-page-heading cockpit-heading-compact">
        <span className="cockpit-eyebrow">HELP FOR THIS CAR</span>
        <h1>我的车，遇到什么问题？</h1>
        <p>
          驻车选问题、联系具体提供者；与手机共用求助记录，不自动接收或调度。
        </p>
      </div>
      <nav className="cockpit-subnav" aria-label="求助次级内容">
        <button
          aria-current={view === "find" ? "page" : undefined}
          onClick={() => showView("find")}
        >
          找工具与提供者
        </button>
        <button
          aria-current={view === "outgoing" ? "page" : undefined}
          onClick={() => showView("outgoing")}
        >
          我发出的求助{outgoing.length ? ` · ${outgoing.length}` : ""}
        </button>
        <button
          aria-current={view === "inbox" ? "page" : undefined}
          onClick={() => showView("inbox")}
        >
          接收端演练 / 归还确认
        </button>
      </nav>
      <p className="cph-emergency">
        <ShieldCheck size={15} />
        <span>
          有人受伤、火情等紧急情况：立即联系120 /
          119，不等待App。普通车辆故障请寻求专业服务；这里不做真实维修、救援或车控。
        </span>
      </p>

      {view === "find" && (
        <>
          <div
            className="cph-problems"
            role="group"
            aria-label="按本车问题找工具"
          >
            {problems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={problem === id}
                onClick={() => {
                  if (isLocked) return;
                  setProblem(id);
                  setSelection(null);
                  setLimit(3);
                }}
              >
                <Icon size={22} />
                <b>{label}</b>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
          <div className="cph-scope" role="group" aria-label="中控求助查询范围">
            <MapPin size={14} />
            {nearbyScopes.map(place => (
              <button
                key={place}
                aria-pressed={state.place === place}
                onClick={() => {
                  if (isLocked || state.place === place) return;
                  setSelection(null);
                  dispatch({ type: "patch", data: { place } });
                }}
              >
                {place}
              </button>
            ))}
          </div>
          <p className="cph-note">
            {scopeCaption(state.place)} · {currentProblem.note}
          </p>
          <div className="cph-list-heading">
            <h2>{currentProblem.label} · 可联系的工具</h2>
            <span>{resources.length} 条公开样例登记</span>
          </div>
          <div className="cph-resource-list" aria-label="问题对应的资源提供者">
            {resources.slice(0, limit).map(resource => {
              const remaining = getResourceAvailability(
                state,
                resource.id,
                resource.quantity,
                resource.returnable
              );
              const selected =
                selection?.source === "resource" &&
                selection.place === state.place &&
                selection.resourceId === resource.id;
              return (
                <article className="cph-resource" key={resource.id}>
                  <div className="cph-resource-heading">
                    <div>
                      <h3>{resource.title}</h3>
                      <p>提供者 · {provider(resource.target)}</p>
                    </div>
                    <span>{resource.verification}</span>
                  </div>
                  <p className="cph-location">
                    <MapPin size={12} />
                    {location(resource.target)}
                  </p>
                  <p className="cph-note">
                    样例未占用 {remaining} / 登记 {resource.quantity}
                    {resource.unit} ·{" "}
                    {remaining
                      ? "仍需当次核对，不代表现场可取"
                      : "暂无余量，不接受新请求"}
                  </p>
                  <div className="cph-resource-actions">
                    <span>
                      {resource.returnable ? "借后归还" : "耗材不归还"}
                    </span>
                    <button
                      className="cockpit-button cockpit-button-blue"
                      disabled={remaining <= 0}
                      aria-expanded={selected}
                      onClick={() => {
                        if (isLocked || remaining <= 0) return;
                        setSelection(
                          selected
                            ? null
                            : {
                                source: "resource",
                                resourceId: resource.id,
                                place: state.place,
                              }
                        );
                      }}
                    >
                      联系这位提供者 <ArrowRight size={14} />
                    </button>
                  </div>
                  {selected && inline(resource)}
                </article>
              );
            })}
          </div>
          {!resources.length && (
            <p className="cph-note">
              此范围暂无对应的公开登记，可切换上海市或联系专业服务；不表示现场没有工具。
            </p>
          )}
          {resources.length > limit && (
            <button
              className="cockpit-text-button"
              onClick={() => setLimit(limit + 3)}
            >
              再看其他提供者（还有 {resources.length - limit} 条）
              <ArrowRight size={14} />
            </button>
          )}
        </>
      )}

      {view === "outgoing" && (
        <section className="cph-outgoing" aria-label="本人发出的共享求助记录">
          <h2>我发出的求助</h2>
          <p className="cph-note">
            包含手机已提交的资源求助，不因当前查询范围改变而丢失。物资交付、工具归还和车辆问题结果分开记录。
          </p>
          {outgoing.length ? (
            outgoing.map(request => {
              const resource = resourceCatalog.find(
                item =>
                  item.id === request.resourceId &&
                  item.target === request.target
              );
              const selected =
                selection?.source === "request" &&
                selection.requestId === request.id;
              return (
                <article className="cph-resource" key={request.id}>
                  <button
                    className="cph-request-open"
                    aria-expanded={selected}
                    onClick={() =>
                      setSelection(
                        selected
                          ? null
                          : { source: "request", requestId: request.id }
                      )
                    }
                  >
                    <span>
                      <small>
                        {provider(request.target)} ·{" "}
                        {requestStatusLabel(request)}
                      </small>
                      <b>{request.topic}</b>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  {selected && inline(resource, request)}
                </article>
              );
            })
          ) : (
            <p className="cph-note">
              还没有求助记录。先选一个问题，再核对提供者与请求内容。
            </p>
          )}
          <button
            className="cockpit-text-button"
            onClick={() => showView("inbox")}
          >
            演练对方接收 · 需明确选择对应提供者 <ArrowRight size={14} />
          </button>
        </section>
      )}

      {view === "inbox" && (
        <>
          <p className="cph-note">
            下面复用原请求收件箱。请主动选择对应提供者的演练身份，再确认接收；不会把发送成功当作交付或问题解决。
          </p>
          <CockpitCenter
            state={state}
            dispatch={dispatch}
            notify={notify}
            setPhonePage={setPhonePage}
            initialTab="inbox"
            hideTabs
          />
        </>
      )}
      <footer className="cph-footer">
        <p>
          公开虚构样例 ·
          无真实消息、库存核验或救援调度。credits不是求助、响应或借用条件。
        </p>
        <button
          className="cockpit-text-button"
          onClick={() => {
            if (isLocked) return;
            dispatch({
              type: "patch",
              data: {
                handoff: {
                  to: "phone",
                  page: "help",
                  label: "其他物资与急救资源核对",
                },
              },
            });
            setPhonePage("help");
            notify("已接续手机查看其他物资；紧急情况不等待App。");
          }}
        >
          手机查看其他物资与急救资源 <ArrowRight size={14} />
        </button>
      </footer>
    </section>
  );
}
