import { useId, useState } from "react";
import {
  Car,
  Check,
  HeartPulse,
  MapPin,
  MessageCircle,
  Send,
  TriangleAlert,
} from "lucide-react";
import { canSee, type Audience, type CardKind } from "./cards";
import { locked, type Activity, type DemoProps } from "./model";
import { getSpot, requestAllowed, requestStatus } from "./nearby";
import NearbyHome from "./NearbyHome";
import "./parking.css";

export type NearbyParkingProps = DemoProps & {
  onView: (id: string, kind: CardKind, audience: Audience) => void;
  onActivity: (activity: Activity) => void;
};
type ResourceProps = Pick<DemoProps, "state" | "dispatch" | "notify">;

export default function NearbyParking({
  state,
  dispatch,
  onView,
  onActivity,
  setPhonePage,
}: NearbyParkingProps) {
  return (
    <section className="nbr nbr-parking" aria-label="附近停车场与车主同好">
      <NearbyHome
        state={state}
        dispatch={dispatch}
        onView={onView}
        onActivity={onActivity}
        setPhonePage={setPhonePage}
      />
    </section>
  );
}

/** Can also be mounted directly on the phone help page; no social or credit gate. */
export function AEDPanel({ state, dispatch, notify }: ResourceProps) {
  const [topic, setTopic] = useState("");
  const [consent, setConsent] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const id = useId();
  const spot = getSpot(state, "snow-host");
  const visible = Boolean(
    spot && canSee(spot.card.carVisibility, "nearby", false)
  );
  const allowed = visible && requestAllowed(state, "snow-host", "resource");
  const disabled = locked(state, "phone");
  const request = [...state.nearRequests]
    .reverse()
    .find(
      item =>
        item.target === "snow-host" &&
        item.sender === "self" &&
        item.kind === "resource"
    );
  const active = Boolean(
    request && !["declined", "resolved"].includes(request.status)
  );
  return (
    <section className="nbr nbr-aed-panel" aria-label="AED资源演练查询">
      <div className="nbr-aed-warning" role="note">
        <TriangleAlert size={25} aria-hidden="true" />
        <div>
          <b>全部为演练，不用于真实急救</b>
          <p>
            真实急救立即呼叫 120，按调度指导行动，不要等待 App
            回应。这里不拨号、不调度、不承诺配送。
          </p>
        </div>
      </div>
      <p className="nbr-small nbr-aed-intro">
        资源查询无需积分、活动报名或建立社交关系。以下均非真实 AED
        网点，无精确距离。
      </p>
      <div className="nbr-section-heading">
        <h3>先看公共服务站示例</h3>
        <span className="nbr-stamp">未核验</span>
      </div>
      {[
        { title: "湖畔公园 · 公共服务站", place: "示例公共入口区域" },
        { title: "城市驿站 · 服务台", place: "示例公共露台区域" },
      ].map(station => (
        <article className="nbr-aed-station" key={station.title}>
          <div className="nbr-station-heading">
            <HeartPulse size={20} aria-hidden="true" />
            <div>
              <h4>{station.title}</h4>
              <span className="nbr-status">公共候选 · 未核验</span>
            </div>
          </div>
          <p className="nbr-small">{station.place} · 非导航地址</p>
          <dl className="nbr-aed-facts">
            <div>
              <dt>演练核对</dt>
              <dd>15:30（模拟时间）</dd>
            </div>
            <div>
              <dt>设备在位</dt>
              <dd>待现场核验</dd>
            </div>
            <div>
              <dt>维护情况</dt>
              <dd>待核验</dd>
            </div>
            <div>
              <dt>取用方式</dt>
              <dd>待确认</dd>
            </div>
          </dl>
          <p className="nbr-note">
            仅展示公共候选信息结构，不声称安全可用；现场询问工作人员并遵循调度指导。
          </p>
        </article>
      ))}
      {visible && spot && (
        <section className="nbr-aed-car" aria-label="已授权车载AED示例">
          <div className="nbr-section-heading">
            <h3>另一个候选：车载示例</h3>
            <span className="nbr-stamp">不是公共站</span>
          </div>
          <div className="nbr-station-heading">
            <Car size={21} aria-hidden="true" />
            <div>
              <h4>{spot.card.carAlias}（雪线号示例）</h4>
              <span className="nbr-status">
                {request?.status === "ready"
                  ? "持有人确认可取（演练）"
                  : request?.status === "delivering"
                    ? "持有人确认运送（演练）"
                    : request?.status === "resolved"
                      ? "请求者已核实取到（演练）"
                      : "已登记 · 未确认可取"}
              </span>
            </div>
          </div>
          <p className="nbr-small">
            城市驿站 · 公共露台侧区位示意。资源持有人独立于车主和当前驾驶者。
          </p>
          <dl className="nbr-aed-facts">
            <div>
              <dt>演练核对</dt>
              <dd>15:30（模拟时间）</dd>
            </div>
            <div>
              <dt>设备在位</dt>
              <dd>
                {request && ["ready", "delivering"].includes(request.status)
                  ? "持有人演练声明，非实物核验"
                  : "登记信息，仍待核验"}
              </dd>
            </div>
            <div>
              <dt>维护情况</dt>
              <dd>待核验</dd>
            </div>
            <div>
              <dt>取用方式</dt>
              <dd>
                {request?.status === "ready"
                  ? "持有人声明可取，具体方式仍需联系"
                  : request?.status === "delivering"
                    ? "持有人声明运送，未表示到达"
                    : "待确认"}
              </dd>
            </div>
          </dl>
          {request && (
            <div className="nbr-transaction" aria-live="polite">
              <b>{requestStatus[request.status]}</b>
              <p className="nbr-small">{request.topic}</p>
              <p className="nbr-note">
                {request.status === "submitted"
                  ? "尚无回应，不要等待此演练；可查看上方其他公共示例候选。"
                  : request.status === "accepted"
                    ? "只确认收到，尚未确认可取或运送。"
                    : request.status === "declined"
                      ? "对方暂未接受；查看其他公共候选，不等待此项。"
                      : request.status === "resolved"
                        ? "本地演练完成，不是实物到达或医疗服务记录。"
                        : "状态来自共享请求回执，不是点击即配送或设备到达。"}
              </p>
              {["ready", "delivering"].includes(request.status) && (
                <button
                  type="button"
                  className="nbr-btn nbr-btn-blue nbr-wide"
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
                  我已核实取到资源（演练）
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            className="nbr-btn nbr-btn-blue nbr-wide"
            disabled={disabled || !allowed || active}
            aria-expanded={formOpen && !active}
            onClick={() => {
              setFormOpen(!formOpen);
              setConsent(false);
            }}
          >
            <MessageCircle size={15} />
            {active
              ? "已请求联系持有人 · 等待回执"
              : allowed
                ? "请求联系资源持有人（演练）"
                : "资源请求当前未开放"}
          </button>
          {formOpen && allowed && !active && (
            <form
              className="nbr-form"
              onSubmit={event => {
                event.preventDefault();
                if (
                  disabled ||
                  !requestAllowed(state, "snow-host", "resource") ||
                  !consent ||
                  !topic.trim()
                ) {
                  notify(
                    "请写明资源核对事项，并确认这是发给雪线号资源持有人的演练请求。"
                  );
                  return;
                }
                dispatch({
                  type: "near-request",
                  target: "snow-host",
                  kind: "resource",
                  topic: topic.trim(),
                });
                setFormOpen(false);
                setTopic("");
                setConsent(false);
              }}
            >
              <label className="nbr-field" htmlFor={`${id}-resource`}>
                本次要核对的事项
                <textarea
                  id={`${id}-resource`}
                  rows={2}
                  maxLength={160}
                  value={topic}
                  onChange={event => setTopic(event.target.value)}
                  placeholder="演练：请核对 AED 在位、维护情况及可取方式"
                />
              </label>
              <label className="nbr-check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={event => setConsent(event.target.checked)}
                />
                <span>
                  确认提交给 {spot.card.carAlias}{" "}
                  对应资源持有人，不是联系车主或急救调度；此为本地演练。
                </span>
              </label>
              <button
                className="nbr-btn nbr-btn-blue nbr-wide"
                disabled={disabled || !topic.trim() || !consent}
              >
                <Send size={15} />
                确认提交资源演练请求
              </button>
            </form>
          )}
          {disabled && (
            <p className="nbr-note">
              资源信息仍可查看；绑定驾驶状态受限时不能发送演练请求。
            </p>
          )}
        </section>
      )}
      <div className="nbr-aed-fallback">
        <MapPin size={17} aria-hidden="true" />
        <p>
          <b>没有回应？查看其他公共示例候选。</b>
          <span>
            上方两处候选始终可读。真实急救不要等待应用，按 120 调度指导行动。
          </span>
        </p>
      </div>
    </section>
  );
}
