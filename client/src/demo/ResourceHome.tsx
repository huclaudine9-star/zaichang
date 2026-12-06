import { useEffect, useId, useState } from "react";
import {
  Activity,
  ArrowRight,
  BriefcaseMedical,
  Car,
  Cylinder,
  Droplets,
  Flame,
  HeartPulse,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Package,
  PlugZap,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { canSee } from "./cards";
import CarActions from "./CarActions";
import type { DemoProps } from "./model";
import {
  getSpot,
  requestAllowed,
  requestStatus,
  type NearRequest,
} from "./nearby";
import {
  getVisibleResources,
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
  source: "picker" | "card" | "request";
  target: string;
  kind: NearRequest["kind"];
  resourceId?: string;
  requestId?: string;
};
const categoryIcons: Record<ResourceCategory, LucideIcon> = {
  aed: HeartPulse,
  oximeter: Droplets,
  monitor: Activity,
  "water-rescue": LifeBuoy,
  "first-aid": BriefcaseMedical,
  power: PlugZap,
  oxygen: Cylinder,
  "fire-rescue": Flame,
};
const places = ["湖畔公园", "城市驿站"] as const;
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
  onView,
}: ResourceHomeProps) {
  const id = useId();
  const [category, setCategory] = useState<ResourceCategory | "all">("all");
  const [picker, setPicker] = useState<"resource" | "move" | null>(null);
  const [selection, setSelection] = useState<InlineSelection | null>(null);
  const resources = getVisibleResources(state);
  const shown = resources.filter(
    item => category === "all" || item.category === category
  );
  // Only known public sample cards; never inspect the private owner card/profile.
  const publicSpots = resourceProviderIds.flatMap(target => {
    const spot = getSpot(state, target);
    return spot &&
      canSee(spot.card.carVisibility, "nearby", false) &&
      spot.place === state.place
      ? [spot]
      : [];
  });
  const providers = publicSpots.filter(spot =>
    resources.some(item => item.target === spot.card.id)
  );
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
    setPicker(null);
    setSelection(null);
  }, [state.place]);

  const location = (target: string) => {
    const spot = publicSpots.find(item => item.card.id === target);
    return spot?.locationPublic
      ? `${spot.zone} · ${spot.slot}`
      : "区位未公开，请当次核对";
  };
  const providerName = (target: string) =>
    publicSpots.find(item => item.card.id === target)?.card.carAlias ||
    "公开物资提供者";

  const openResource = (
    resource: ResourceEntry,
    source: InlineSelection["source"]
  ) => {
    setSelection({
      place: state.place,
      source,
      target: resource.target,
      kind: "resource",
      resourceId: resource.id,
    });
    if (source !== "picker") setPicker(null);
  };
  const openMove = (target: string, source: InlineSelection["source"]) => {
    setSelection({ place: state.place, source, target, kind: "move" });
    if (source !== "picker") setPicker(null);
  };
  const togglePicker = (kind: "resource" | "move") => {
    setSelection(null);
    setPicker(current => (current === kind ? null : kind));
  };
  const toggleCategory = (next: ResourceCategory) => {
    setCategory(current => (current === next ? "all" : next));
    setSelection(null);
    setPicker(null);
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
    // Recheck current permission/registration rather than retaining stale selected data.
    if (current.resourceId && !resource) return null;
    const allowed = requestAllowed(state, current.target, current.kind);
    return (
      <div className="rh-inline" id={`${id}-inline`}>
        <div className="rh-inline-heading">
          <span>
            <b>
              {current.kind === "move"
                ? "联系挪车"
                : current.kind === "resource"
                  ? "联系提供者 · 核对资源"
                  : "联系事项"}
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
        {current.source === "picker" &&
          current.kind === "resource" &&
          resource && (
            <label
              className="rh-resource-select"
              htmlFor={`${id}-resource-select`}
            >
              要核对哪件资源？
              <select
                id={`${id}-resource-select`}
                value={resource.id}
                onChange={event => {
                  const next = resources.find(
                    item => item.id === event.target.value
                  );
                  if (next) openResource(next, "picker");
                }}
              >
                {resources
                  .filter(item => item.target === current.target)
                  .map(item => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
        {resource && current.kind === "resource" && (
          <p className="rh-inline-note">
            {resource.mode === "verify"
              ? "仅联系核对，适配尚未验证。"
              : "可以联系核对，不代表当次已可取。"}
            {resource.safety}
          </p>
        )}
        {allowed ? (
          <CarActions
            key={`${current.source}-${current.target}-${current.kind}-${current.resourceId ?? current.requestId ?? "contact"}`}
            state={state}
            dispatch={dispatch}
            notify={notify}
            cardId={current.target}
            compact
            initialKind={current.kind}
            resourceName={
              resource && current.kind === "resource"
                ? `${resource.title}（${resource.requestScope}）`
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

      <div className="rh-places" role="group" aria-label="切换附近场所">
        {places.map(place => (
          <button
            type="button"
            key={place}
            aria-pressed={state.place === place}
            onClick={() => {
              if (state.place === place) return;
              setSelection(null);
              setPicker(null);
              setCategory("all");
              dispatch({ type: "patch", data: { place } });
            }}
          >
            <MapPin size={13} aria-hidden="true" />
            {place}
          </button>
        ))}
      </div>

      <div className="rh-primary-actions">
        <button
          type="button"
          className="rh-contact"
          aria-expanded={picker === "resource"}
          aria-controls={`${id}-provider-picker`}
          onClick={() => togglePicker("resource")}
        >
          <MessageCircle size={21} aria-hidden="true" />
          <span>
            <b>联系提供者</b>
            <small>选物资 · 当次核对</small>
          </span>
        </button>
        <button
          type="button"
          className="rh-move"
          aria-expanded={picker === "move"}
          aria-controls={`${id}-provider-picker`}
          onClick={() => togglePicker("move")}
        >
          <Truck size={21} aria-hidden="true" />
          <span>
            <b>联系挪车</b>
            <small>选接收人 · 说明事项</small>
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
        <div
          className="rh-category-grid"
          role="group"
          aria-label="筛选资源类别"
        >
          {resourceCategories.map(item => {
            const Icon = categoryIcons[item.id];
            const count = resources.filter(
              resource => resource.category === item.id
            ).length;
            return (
              <button
                type="button"
                key={item.id}
                aria-pressed={category === item.id}
                onClick={() => toggleCategory(item.id)}
              >
                <Icon size={21} aria-hidden="true" />
                <b>{item.title}</b>
                <small>{count ? `${count} 项登记` : "暂无登记"}</small>
              </button>
            );
          })}
        </div>
      </section>

      {picker && (
        <section
          className="rh-picker"
          id={`${id}-provider-picker`}
          aria-label={
            picker === "resource" ? "选择资源提供者" : "选择挪车接收人"
          }
        >
          <div className="rh-heading">
            <h3>
              {picker === "resource"
                ? "选择提供者，再核对资源"
                : "选择需要联系的挪车接收人"}
            </h3>
            <button
              type="button"
              className="rh-icon-button"
              aria-label="收起提供者选择"
              onClick={() => {
                setPicker(null);
                setSelection(null);
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p>
            {picker === "resource"
              ? "资源与聊天分别授权；不愿聊天，也可接受物资核对。"
              : "只向公开样例的工具接收人提交事项，不自动移动车辆。"}
          </p>
          <div className="rh-provider-list">
            {(picker === "resource" ? providers : publicSpots).map(spot => {
              const offered = resources.filter(
                item => item.target === spot.card.id
              );
              const allowed = requestAllowed(state, spot.card.id, picker);
              return (
                <button
                  type="button"
                  key={spot.card.id}
                  disabled={!allowed}
                  aria-pressed={
                    selection?.source === "picker" &&
                    selection.target === spot.card.id &&
                    selection.kind === picker
                  }
                  onClick={() => {
                    if (picker === "resource" && offered[0])
                      openResource(offered[0], "picker");
                    else if (picker === "move")
                      openMove(spot.card.id, "picker");
                  }}
                >
                  <span>
                    <b>{spot.card.carAlias}</b>
                    <small>{location(spot.card.id)}</small>
                    <em>
                      {picker === "resource"
                        ? offered.map(item => item.title).join(" · ")
                        : allowed
                          ? "挪车事项授权开放"
                          : "挪车事项未开放"}
                    </em>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {!(picker === "resource" ? providers : publicSpots).length && (
            <p className="rh-empty-copy">
              本场暂无对应公开提供者，可切换场所查看。
            </p>
          )}
          {selection?.source === "picker" && renderInline(selection)}
        </section>
      )}

      <section
        className="rh-resources"
        aria-labelledby={`${id}-resource-heading`}
      >
        <div className="rh-heading rh-list-heading">
          <h3 id={`${id}-resource-heading`}>
            {category === "all"
              ? "本场公开资源"
              : resourceCategories.find(item => item.id === category)?.title}
          </h3>
          {category === "all" ? (
            <span>{shown.length} 项登记</span>
          ) : (
            <button
              type="button"
              className="rh-text-button"
              onClick={() => {
                setCategory("all");
                setSelection(null);
              }}
            >
              全部资源
            </button>
          )}
        </div>
        <div className="rh-resource-list">
          {shown.map(resource => {
            const Icon = categoryIcons[resource.category];
            const active =
              selection?.source === "card" &&
              selection.resourceId === resource.id;
            const moveAllowed = requestAllowed(state, resource.target, "move");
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
                    {resource.mode === "verify" ? "仅核对" : "可联系核对"}
                  </span>
                </div>
                <p className="rh-location">
                  <MapPin size={12} aria-hidden="true" />
                  {location(resource.target)}
                </p>
                <p className="rh-amount">{resource.amount}</p>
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
                <div className="rh-card-actions">
                  <button
                    type="button"
                    className="rh-contact-button"
                    aria-expanded={Boolean(
                      active && selection?.kind === "resource"
                    )}
                    onClick={() => {
                      if (active && selection?.kind === "resource")
                        setSelection(null);
                      else openResource(resource, "card");
                    }}
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    {resource.mode === "verify" ? "联系核对供电" : "联系提供者"}
                  </button>
                  <button
                    type="button"
                    disabled={!moveAllowed}
                    aria-expanded={Boolean(
                      active && selection?.kind === "move"
                    )}
                    onClick={() => {
                      if (active && selection?.kind === "move")
                        setSelection(null);
                      else
                        setSelection({
                          place: state.place,
                          source: "card",
                          target: resource.target,
                          kind: "move",
                          resourceId: resource.id,
                        });
                      setPicker(null);
                    }}
                  >
                    <Truck size={15} aria-hidden="true" />
                    {moveAllowed ? "联系挪车" : "挪车未开放"}
                  </button>
                </div>
                {active && selection && renderInline(selection)}
                <button
                  type="button"
                  className="rh-card-link"
                  onClick={() => onView(resource.target, "car", "nearby")}
                >
                  提供者车卡 <ArrowRight size={11} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
        {!shown.length && (
          <div className="rh-empty" role="status">
            <Package size={24} aria-hidden="true" />
            <b>本场暂无这一类别的公开登记</b>
            <p>不表示现场没有物资；紧急情况请立即呼救，不等待 App。</p>
            <button
              type="button"
              className="rh-text-button"
              onClick={() => setCategory("all")}
            >
              看本场全部资源
            </button>
          </div>
        )}
      </section>

      <section
        className="rh-requests"
        aria-labelledby={`${id}-request-heading`}
      >
        <div className="rh-heading">
          <h3 id={`${id}-request-heading`}>我的本场事项</h3>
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
                onClick={() => {
                  setPicker(null);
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
                        }
                  );
                }}
              >
                <span>
                  <small>
                    {requestLabels[request.kind]} ·{" "}
                    {providerName(request.target)}
                  </small>
                  <b>{request.topic}</b>
                  <em>{requestStatus[request.status]}</em>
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
            还没有事项。上方直接选择资源或挪车接收人即可。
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
