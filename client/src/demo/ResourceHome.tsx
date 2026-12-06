import { useEffect, useId, useState } from "react";
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  BriefcaseMedical,
  Car,
  Cylinder,
  Droplets,
  Flame,
  Gauge,
  HeartPulse,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Package,
  PlugZap,
  ScanLine,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { canSee } from "./cards";
import CarActions from "./CarActions";
import { nearbyScopes, scopeCaption, scopeContains } from "./geo";
import type { DemoProps } from "./model";
import {
  getResourceAvailability,
  getSpot,
  requestAllowed,
  requestStatusLabel,
  type NearRequest,
} from "./nearby";
import {
  getVisibleResources,
  ordinaryToolCategories,
  resourceCategories,
  resourceProviderIds,
  type ResourceCategory,
  type ResourceEntry,
} from "./resource-catalog";
import "./resource-home.css";

export type ResourceHomeProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  onView: (id: string, kind: "car", audience: "nearby") => void;
};

type InlineSelection = {
  place: string;
  source: "card" | "request";
  target: string;
  kind: NearRequest["kind"];
  resourceId?: string;
  requestId?: string;
};
type ResourceFilter = ResourceCategory | "all" | "tools" | "tire";
const problemFilters: { label: string; filter: ResourceFilter }[] = [
  { label: "电瓶亏电", filter: "jumpstarter" },
  { label: "轮胎问题", filter: "tire" },
  { label: "缺一件工具", filter: "tools" },
];
const categoryIcons: Record<ResourceCategory, LucideIcon> = {
  aed: HeartPulse,
  oximeter: Droplets,
  monitor: Activity,
  "water-rescue": LifeBuoy,
  "first-aid": BriefcaseMedical,
  power: PlugZap,
  oxygen: Cylinder,
  "fire-rescue": Flame,
  jumpstarter: BatteryCharging,
  pump: Gauge,
  jack: Wrench,
};
const requestLabels: Record<NearRequest["kind"], string> = {
  chat: "联系事项",
  move: "挪车事项",
  resource: "资源事项",
};

export default function ResourceHome({
  state,
  dispatch,
  notify,
  setPhonePage,
}: ResourceHomeProps) {
  const id = useId();
  const [category, setCategory] = useState<ResourceFilter>("all");
  const [listOpen, setListOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(6);
  const [selection, setSelection] = useState<InlineSelection | null>(null);
  const resources = getVisibleResources(state);
  const shown = resources.filter(item => {
    if (category === "tools")
      return ordinaryToolCategories.includes(item.category);
    if (category === "tire")
      return item.category === "jack" || item.category === "pump";
    return category === "all" || item.category === category;
  });
  const displayed = shown.slice(0, visibleLimit);
  // Only known public sample cards; never inspect the private owner card/profile.
  const publicSpots = resourceProviderIds.flatMap(target => {
    const spot = getSpot(state, target);
    return spot &&
      canSee(spot.card.carVisibility, "nearby", false) &&
      spot.locationPublic &&
      scopeContains(spot.place, state.place)
      ? [spot]
      : [];
  });
  const providerCount = new Set(resources.map(item => item.target)).size;
  const outgoing = state.nearRequests.filter(
    request =>
      request.sender === "self" &&
      publicSpots.some(spot => spot.card.id === request.target)
  );
  const pendingCount = outgoing.filter(
    request => !["declined", "resolved"].includes(request.status)
  ).length;

  useEffect(() => {
    setCategory("all");
    setListOpen(false);
    setVisibleLimit(6);
    setSelection(null);
  }, [state.place]);

  const location = (target: string) => {
    const spot = publicSpots.find(item => item.card.id === target);
    return spot?.locationPublic
      ? `${spot.place} · ${spot.zone}`
      : "区位未公开，请当次核对";
  };
  const providerName = (target: string) =>
    publicSpots.find(item => item.card.id === target)?.card.carAlias ||
    "公开物资提供者";
  const availability = (resource: ResourceEntry) =>
    getResourceAvailability(
      state,
      resource.id,
      resource.quantity,
      resource.returnable
    );
  const openResource = (resource: ResourceEntry) => {
    if (availability(resource) <= 0) return;
    setSelection(current =>
      current?.source === "card" && current.resourceId === resource.id
        ? null
        : {
            place: state.place,
            source: "card",
            target: resource.target,
            kind: "resource",
            resourceId: resource.id,
          }
    );
  };
  const toggleCategory = (next: ResourceFilter) => {
    const closing = listOpen && category === next;
    setCategory(closing ? "all" : next);
    setListOpen(!closing);
    setVisibleLimit(3);
    setSelection(null);
  };

  const renderInline = (current: InlineSelection) => {
    if (
      current.place !== state.place ||
      !publicSpots.some(spot => spot.card.id === current.target)
    ) {
      return null;
    }
    const resource = current.resourceId
      ? resources.find(item => item.id === current.resourceId)
      : undefined;
    // Recheck current permissions/equipment rather than retaining stale selection.
    if (current.resourceId && !resource) return null;
    const allowed = requestAllowed(state, current.target, current.kind);
    return (
      <div className="rh-inline" id={`${id}-inline`}>
        <div className="rh-inline-heading">
          <span>
            <b>
              {current.source === "request"
                ? `查看${requestLabels[current.kind]}`
                : "联系提供者 · 核对资源"}
            </b>
            <small>
              {providerName(current.target)} · {location(current.target)}
            </small>
          </span>
          <button
            type="button"
            className="rh-icon-button"
            aria-label="收起当前联系事项"
            onClick={() => setSelection(null)}
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {resource && (
          <p className="rh-inline-note">
            样例登记 {resource.quantity} {resource.unit}，不是现场可取数量。
            {resource.mode === "verify" ? "适配尚未验证。" : "请当次核对。"}
            {resource.safety}
          </p>
        )}
        {allowed || current.source === "request" ? (
          <CarActions
            key={`${current.source}-${current.target}-${current.kind}-${current.resourceId ?? current.requestId ?? "contact"}`}
            state={state}
            dispatch={dispatch}
            notify={notify}
            cardId={current.target}
            compact
            initialKind={current.kind}
            resourceId={resource?.id}
            resourceQuantity={resource?.quantity}
            returnable={resource?.returnable}
            assistanceOptions={resource?.assistanceOptions}
            resourceName={
              resource
                ? `${resource.title}，样例登记 ${resource.quantity}${resource.unit}（${resource.requestScope}）`
                : undefined
            }
          />
        ) : (
          <p className="rh-inline-note" role="status">
            此项授权当前未开放；不会替提供者打开联系或资源权限。
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="rh" aria-label="附近资源首页">
      <header className="rh-header">
        <div>
          <h2>附近，能帮什么？</h2>
          <p>先找资源，直接联系；不必先认识。</p>
        </div>
        <span
          className="rh-demo"
          title="公开虚构样例，仅本地流程演练，无真实通知、库存或救援调度"
        >
          DEMO
        </span>
      </header>

      <div className="rh-places" role="group" aria-label="切换资源查询范围">
        {nearbyScopes.map(place => (
          <button
            type="button"
            key={place}
            aria-pressed={state.place === place}
            onClick={() => {
              if (state.place === place) return;
              setSelection(null);
              setListOpen(false);
              setCategory("all");
              dispatch({ type: "patch", data: { place } });
            }}
          >
            <MapPin size={13} aria-hidden="true" />
            {place}
          </button>
        ))}
      </div>
      <p className="rh-scope-caption">{scopeCaption(state.place)}</p>

      <div className="rh-primary-actions">
        <button
          type="button"
          className="rh-contact"
          aria-expanded={listOpen}
          aria-controls={`${id}-resource-list`}
          onClick={() => {
            setListOpen(current => !current);
            setCategory("all");
            setVisibleLimit(6);
            setSelection(null);
          }}
        >
          <MessageCircle size={21} aria-hidden="true" />
          <span>
            <b>联系提供者</b>
            <small>选资源 · 当次核对</small>
          </span>
        </button>
        <button
          type="button"
          className="rh-move"
          onClick={() => setPhonePage("scan")}
        >
          <ScanLine size={21} aria-hidden="true" />
          <span>
            <b>联系挪车</b>
            <small>扫码车贴 · 确认接收对象</small>
          </span>
        </button>
      </div>

      <p className="rh-emergency">
        <HeartPulse size={14} aria-hidden="true" />
        <span>
          <b>急救不等 App，也无积分门槛。</b>立即拨打 <a href="tel:120">120</a>{" "}
          / <a href="tel:119">119</a>，物资由旁人并行查找。
        </span>
      </p>

      <section
        className="rh-categories"
        aria-labelledby={`${id}-category-heading`}
      >
        <div className="rh-heading">
          <h3 id={`${id}-category-heading`}>需要什么？</h3>
          <button
            type="button"
            className="rh-text-button"
            onClick={() => {
              dispatch({ type: "patch", data: { helpTab: "aed" } });
              setPhonePage("help");
            }}
          >
            AED 快速查询 <ArrowRight size={12} aria-hidden="true" />
          </button>
        </div>
        <div className="rh-problem-heading">
          <b>遇到什么情况？</b>
          <span>不用先懂设备名称</span>
        </div>
        <div className="rh-problems" role="group" aria-label="按车辆问题找工具">
          {problemFilters.map(problem => (
            <button
              type="button"
              key={problem.filter}
              aria-pressed={listOpen && category === problem.filter}
              aria-controls={`${id}-resource-list`}
              onClick={() => toggleCategory(problem.filter)}
            >
              {problem.label}
              <ArrowRight size={11} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div
          className="rh-category-grid"
          role="group"
          aria-label="按资源类别查看提供者"
        >
          {resourceCategories.map(item => {
            const Icon = categoryIcons[item.id];
            const entries = resources.filter(
              resource => resource.category === item.id
            );
            const count = entries.length;
            const providers = new Set(entries.map(resource => resource.target))
              .size;
            const quantity = entries.reduce(
              (total, resource) => total + resource.quantity,
              0
            );
            const unit = entries[0]?.unit;
            const expanded = listOpen && category === item.id;
            return (
              <button
                type="button"
                key={item.id}
                aria-pressed={expanded}
                aria-expanded={expanded}
                aria-controls={`${id}-resource-list`}
                onClick={() => toggleCategory(item.id)}
              >
                <Icon size={21} aria-hidden="true" />
                <b>{item.title}</b>
                <span className="rh-category-count">{count} 条登记</span>
                <small>
                  {providers} 位提供者 · {quantity}
                  {unit ?? "件"}
                </small>
                <span className="rh-category-link">
                  {expanded ? "收起列表" : "看提供者"}
                  <ArrowRight size={9} aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
        <p className="rh-catalog-caption">
          {resources.length} 条公开样例登记 · {providerCount} 位提供者。
          数量按登记汇总，不代表现场可取。
        </p>
      </section>
      <button
        type="button"
        className="rh-more-button"
        onClick={() => setPhonePage("encounter")}
      >
        演一次完整相遇
        <ArrowRight size={13} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="rh-more-button"
        onClick={() => setPhonePage("gratitude")}
      >
        演一次互助感谢 · 完成后再说谢谢
        <ArrowRight size={13} aria-hidden="true" />
      </button>

      <section
        className="rh-resources"
        id={`${id}-resource-list`}
        aria-labelledby={`${id}-resource-heading`}
        hidden={!listOpen}
      >
        <div className="rh-heading rh-list-heading">
          <h3 id={`${id}-resource-heading`}>
            {category === "all"
              ? "范围内的资源提供者"
              : category === "tire"
                ? "轮胎问题 · 工具组合"
                : category === "tools"
                  ? "缺一件工具 · 普通工具提供者"
                  : `${resourceCategories.find(item => item.id === category)?.title} · 提供者`}
          </h3>
          <button
            type="button"
            className="rh-text-button"
            onClick={() => {
              setListOpen(false);
              setCategory("all");
              setSelection(null);
            }}
          >
            收起列表
          </button>
        </div>
        <p className="rh-list-caption">
          {shown.length} 条登记 · {new Set(shown.map(item => item.target)).size}{" "}
          位提供者
          {category !== "all" && (
            <button
              type="button"
              className="rh-text-button"
              onClick={() => {
                setCategory("all");
                setVisibleLimit(6);
                setSelection(null);
              }}
            >
              全部资源
            </button>
          )}
        </p>
        {listOpen && (
          <div className="rh-resource-list">
            {displayed.map(resource => {
              const Icon = categoryIcons[resource.category];
              const active =
                selection?.source === "card" &&
                selection.resourceId === resource.id;
              const remaining = availability(resource);
              const unavailable = remaining <= 0;
              const unavailableLabel = resource.returnable
                ? "借出中"
                : "暂无余量";
              return (
                <article
                  className={`rh-resource ${active ? "rh-selected" : ""}`}
                  key={resource.id}
                >
                  <div className="rh-resource-heading">
                    <span className="rh-resource-icon">
                      <Icon size={23} aria-hidden="true" />
                    </span>
                    <div>
                      <h4>{resource.title}</h4>
                      <p>提供者 · {providerName(resource.target)}</p>
                    </div>
                    <span
                      className={`rh-verification ${resource.mode === "verify" ? "rh-verify-only" : ""}`}
                    >
                      {resource.mode === "verify"
                        ? "仅核对"
                        : resource.verification}
                    </span>
                  </div>
                  <p className="rh-location">
                    <MapPin size={12} aria-hidden="true" />
                    {location(resource.target)}
                  </p>
                  <p className="rh-amount">{resource.amount}</p>
                  <p
                    className={`rh-availability ${unavailable ? "rh-unavailable" : ""}`}
                  >
                    {unavailable
                      ? `${unavailableLabel} · 保留登记，暂不接受新联系`
                      : `样例未占用 ${remaining}${resource.unit} · 仍需当次确认`}
                    <span>
                      {resource.returnable ? "借后归还" : "耗材不归还"}
                    </span>
                  </p>
                  <details className="rh-details">
                    <summary>详细核对 · 方式与安全说明</summary>
                    <dl className="rh-facts">
                      <div>
                        <dt>方式</dt>
                        <dd>{resource.offer}</dd>
                      </div>
                      <div>
                        <dt>核对</dt>
                        <dd>
                          <b>{resource.verification}</b> · {resource.condition}
                        </dd>
                      </div>
                    </dl>
                    <p className="rh-safety">{resource.safety}</p>
                  </details>
                  <div className="rh-card-actions">
                    <button
                      type="button"
                      className="rh-contact-button"
                      aria-expanded={active}
                      disabled={unavailable}
                      onClick={() => openResource(resource)}
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                      {unavailable ? unavailableLabel : "联系提供者"}
                    </button>
                  </div>
                  {active && selection && renderInline(selection)}
                </article>
              );
            })}
          </div>
        )}
        {shown.length > displayed.length && (
          <button
            type="button"
            className="rh-more-button"
            onClick={() => setVisibleLimit(current => current + 6)}
          >
            显示更多登记（还有 {shown.length - displayed.length} 条）
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        )}
        {!shown.length && (
          <div className="rh-empty" role="status">
            <Package size={24} aria-hidden="true" />
            <b>此范围暂无这一类别的公开登记</b>
            <p>不表示现场没有物资；紧急情况请立即呼救，不等待 App。</p>
            <button
              type="button"
              className="rh-text-button"
              onClick={() => setCategory("all")}
            >
              看此范围全部资源
            </button>
          </div>
        )}
      </section>

      <section
        className="rh-requests"
        aria-labelledby={`${id}-request-heading`}
      >
        <div className="rh-heading">
          <h3 id={`${id}-request-heading`}>我的范围内事项</h3>
          <span>
            {pendingCount ? `${pendingCount} 项未结束` : "收到 ≠ 已解决"}
          </span>
        </div>
        {outgoing.length ? (
          outgoing.map(request => (
            <article className="rh-request" key={request.id}>
              <button
                type="button"
                aria-expanded={
                  selection?.source === "request" &&
                  selection.requestId === request.id
                }
                onClick={() =>
                  setSelection(current =>
                    current?.source === "request" &&
                    current.requestId === request.id
                      ? null
                      : {
                          place: state.place,
                          source: "request",
                          target: request.target,
                          kind: request.kind,
                          requestId: request.id,
                          resourceId:
                            "resourceId" in request &&
                            typeof request.resourceId === "string"
                              ? request.resourceId
                              : undefined,
                        }
                  )
                }
              >
                <span>
                  <small>
                    {requestLabels[request.kind]} ·{" "}
                    {providerName(request.target)}
                  </small>
                  <b>{request.topic}</b>
                  <em>{requestStatusLabel(request)}</em>
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              {selection?.source === "request" &&
                selection.requestId === request.id &&
                renderInline(selection)}
            </article>
          ))
        ) : (
          <p className="rh-empty-copy">
            还没有事项。点资源类别联系提供者；需要挪车请从顶部扫码进入。
          </p>
        )}
      </section>
      <p className="rh-close-loop">
        持有人回应 → 当次核对 → 请求者核实交付 /
        通路恢复，才结束事项；不会自动取用或移动。
      </p>
      <footer className="rh-footer">
        <small>公开虚构资源、数量与区位 · 无真实通知、库存或救援调度</small>
        <button
          type="button"
          className="rh-card-link"
          onClick={() => {
            dispatch({ type: "patch", data: { helpTab: "resources" } });
            setPhonePage("help");
          }}
        >
          <Package size={12} aria-hidden="true" />
          资源核对与取送说明 <ArrowRight size={11} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="rh-card-link"
          onClick={() => setPhonePage("cards")}
        >
          <Car size={12} aria-hidden="true" />
          车卡与公开设置 <ArrowRight size={11} aria-hidden="true" />
        </button>
      </footer>
    </section>
  );
}
