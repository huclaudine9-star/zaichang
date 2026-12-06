import { scopeContains } from "./geo";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bandage,
  HeartPulse,
  Package,
  Truck,
  Wrench,
  PlugZap,
  Check,
} from "lucide-react";
import type { DemoProps } from "./model";
import { getSpot, requestAllowed, requestStatusLabel } from "./nearby";
import { AEDPanel } from "./NearbyParking";
import CarActions from "./CarActions";
import "./nearby-help.css";

type Props = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  onView: (id: string, kind: "car", audience: "nearby") => void;
};
const resources = [
  {
    id: "dressing",
    target: "camp-host",
    place: "漕河泾公园",
    title: "敷料与医用手套",
    icon: Bandage,
    kind: "物资取送",
    amount: "敷料 2 包 · 手套 2 副",
    detail: "急救药箱内登记的具体耗材",
    condition: "包装、有效期与储存状况待当次核对",
    access: "由持有人取出，或指定的人取送",
    note: "供给物资不等于拥有医疗执行资格；由旁人并行查找，不让施救者等待。",
    usable: true,
  },
  {
    id: "pump",
    target: "snow-host",
    place: "上海市",
    title: "充气泵与测压工具",
    icon: Wrench,
    kind: "工具 / 到场协助",
    amount: "充气泵 1 台",
    detail: "可询问借用，或是否能带到车旁",
    condition: "接口、电量和本车标示压力待核对",
    access: "持有人确认借用或现场协助",
    note: "仅安全停车后的维护性补气；明显损伤、快速漏气或不能判断时转专业检查。",
    usable: true,
  },
  {
    id: "v2l",
    target: "snow-host",
    place: "上海市",
    title: "车辆对外供电",
    icon: PlugZap,
    kind: "条件候选",
    amount: "装置与适配待确认",
    detail: "电动轮椅等需要原厂充电器与确认适配",
    condition: "车辆—放电装置—充电器组合尚未验证",
    access: "车主必须到场核对并留场",
    note: "不承诺充几分钟能离场，不默认密闭地下车库适用；未验证组合不开放取用。",
    usable: false,
  },
];
export default function NearbyHelp({
  state,
  dispatch,
  notify,
  setPhonePage,
  onView,
}: Props) {
  const [tab, setTab] = useState<"resources" | "requests" | "aed">(
    state.helpTab
  );
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    dispatch({ type: "patch", data: { helpTab: "resources" } });
  }, [dispatch]);
  const shown = resources.filter(item =>
    scopeContains(item.place, state.place)
  );
  const chosen = shown.find(item => item.id === selected);
  const outgoing = state.nearRequests.filter(
    item => item.sender === "self" && item.kind !== "chat"
  );
  return (
    <section className="nh" aria-label="附近互助">
      <header className="nh-header">
        <button
          className="icon-btn"
          aria-label="返回首页"
          onClick={() => setPhonePage("nearby")}
        >
          <ArrowLeft size={20} />
        </button>
        <h2>附近，帮得上忙</h2>
        <HeartPulse size={20} />
      </header>
      <div className="nh-intro">
        <span>HELP FIRST · {state.place}</span>
        <h3>先解决一件实际的事。</h3>
        <p>不必认识对方，也能问问这辆车能帮什么。</p>
      </div>
      <div className="nh-emergency">
        <HeartPulse size={19} />
        <p>
          <b>紧急情况不等 App</b>
          <span>立即拨打 120 / 119；物资由旁人并行查询。本页只演示流程。</span>
        </p>
      </div>
      <div className="nh-tabs" role="group" aria-label="附近互助内容">
        <button
          aria-pressed={tab === "resources"}
          onClick={() => setTab("resources")}
        >
          找物资与工具
        </button>
        <button
          aria-pressed={tab === "requests"}
          onClick={() => setTab("requests")}
        >
          我的求助{outgoing.length ? ` ${outgoing.length}` : ""}
        </button>
        <button aria-pressed={tab === "aed"} onClick={() => setTab("aed")}>
          AED 快速查询
        </button>
      </div>
      {tab === "aed" ? (
        <AEDPanel state={state} dispatch={dispatch} notify={notify} />
      ) : tab === "requests" ? (
        <div className="nh-requests">
          {outgoing.length ? (
            outgoing.map(request => (
              <article key={request.id}>
                <span>{request.kind === "move" ? "挪车" : "资源取送"}</span>
                <b>{request.topic}</b>
                <p>{requestStatusLabel(request)}</p>
                <button onClick={() => onView(request.target, "car", "nearby")}>
                  查看事项与回应 <ArrowRight size={14} />
                </button>
              </article>
            ))
          ) : (
            <div className="nh-empty">
              <Package size={25} />
              <b>还没有求助事项</b>
              <p>先找到对应车卡，再确认具体需要。</p>
            </div>
          )}
        </div>
      ) : (
        <>
          <button className="nh-move" onClick={() => setPhonePage("nearby")}>
            <Truck size={22} />
            <span>
              <b>车被挡了？联系挪车</b>
              <small>回到车辆图，选中对应车卡的挪车入口</small>
            </span>
            <ArrowRight size={16} />
          </button>
          <div className="nh-heading">
            <h3>附近登记的物资</h3>
            <span>拥有 ≠ 当次可交付</span>
          </div>
          {shown.map(item => {
            const spot = getSpot(state, item.target);
            const open =
              item.usable && requestAllowed(state, item.target, "resource");
            const Icon = item.icon;
            return (
              <article
                className={`nh-resource ${chosen?.id === item.id ? "nh-selected" : ""}`}
                key={item.id}
              >
                <div className="nh-resource-top">
                  <Icon size={23} />
                  <span>{item.kind}</span>
                  <small>{item.usable ? "待当次核对" : "适配未确认"}</small>
                </div>
                <h4>{item.title}</h4>
                <p className="nh-amount">{item.amount}</p>
                <p>{item.detail}</p>
                <dl>
                  <div>
                    <dt>对应车卡</dt>
                    <dd>{spot?.card.carAlias ?? "供给未公开"}</dd>
                  </div>
                  <div>
                    <dt>区位</dt>
                    <dd>
                      {spot?.locationPublic
                        ? `${spot.zone} · ${spot.slot}`
                        : "未公开"}
                    </dd>
                  </div>
                  <div>
                    <dt>检查状态</dt>
                    <dd>{item.condition}</dd>
                  </div>
                  <div>
                    <dt>取送方式</dt>
                    <dd>{item.access}</dd>
                  </div>
                </dl>
                <p className="nh-caution">{item.note}</p>
                <div className="nh-resource-actions">
                  <button
                    disabled={!open}
                    aria-expanded={chosen?.id === item.id}
                    onClick={() =>
                      setSelected(chosen?.id === item.id ? null : item.id)
                    }
                  >
                    {open ? "核对并请求取送" : "尚不开放取用"}
                    <ArrowRight size={14} />
                  </button>
                  <button onClick={() => onView(item.target, "car", "nearby")}>
                    看对应车卡
                  </button>
                </div>
                {chosen?.id === item.id && open && (
                  <CarActions
                    key={item.id}
                    state={state}
                    dispatch={dispatch}
                    notify={notify}
                    cardId={item.target}
                    resourceName={item.title}
                  />
                )}
              </article>
            );
          })}
          <div className="nh-close-loop">
            <Check size={16} />
            <p>
              <b>收到请求，不等于完成帮助</b>
              <span>
                持有人确认 → 核对能否取用 / 送出 →
                请求者核实交付，才结束这次事项。
              </span>
            </p>
          </div>
          <details className="nh-conditions">
            <summary>还有哪些可以帮一把？</summary>
            <p>
              空轮椅取放：先征得本人同意，只搬已折叠空轮椅，不扶抱转移，不搜索其他物品。
            </p>
            <p>
              安全带切割 / 破窗工具：需核对工具与目标窗位适配，不等待 App
              匹配，不分派危险破拆或涉水任务。
            </p>
          </details>
        </>
      )}
      <p className="nh-demo-note">
        资源、数量与区位均为展示样例；无真实通知、解锁或急救调度。耗材检查、库存扣减与设备兼容验证尚未接入。
      </p>
    </section>
  );
}
