import { useReducer, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Car,
  LayoutPanelLeft,
  LockKeyhole,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  CheckCircle2,
  X,
  CircleHelp,
  ScanLine,
} from "lucide-react";
import {
  initialState,
  reducer,
  currentRegistration,
  activities,
  type Page,
  type VehicleState,
} from "../demo/model";
import Phone from "../demo/Phone";
import Cockpit from "../demo/Cockpit";
import HUD from "../demo/HUD";
import "../demo/three-screen.css";
import { Mark } from "../demo/Visuals";
import "../demo/cockpit.css";

export default function Home() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [view, setView] = useState<"phone" | "cockpit" | "hud" | "both">(
    "phone"
  );
  const [phonePage, setPhonePageRaw] = useState<Page>("nearby");
  const setPhonePage = (page: Page) => {
    if (view === "hud" || view === "cockpit") setView("both");
    if (page === "together") {
      const activity = currentRegistration(state);
      if (activity)
        dispatch({ type: "patch", data: { selected: activity.id } });
    }
    setPhonePageRaw(page);
  };
  const [sessionKey, setSessionKey] = useState(0);
  const [toast, setToast] = useState("");
  const [help, setHelp] = useState(false);
  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 4200);
  };
  const props = { state, dispatch, notify, phonePage, setPhonePage };
  const scenarios: [string, Page, string][] = [
    ["01", "nearby", "停车场里的授权车卡"],
    ["02", "intent", "找到自己的参加节奏"],
    ["03", "detail", "核对条件，确认参加"],
    ["04", "together", "做件小事，慢慢熟悉"],
    ["05", "connections", "结束之后，自愿联系"],
    ["06", "cards", "人卡与痛车工作室"],
    ["07", "tools", "挪车工具，不必交友"],
    ["08", "credits", "一点感谢，小小装饰"],
    ["09", "help", "互助与公共资源"],
  ];
  const states: [VehicleState, string][] = [
    ["parked", "安全驻车"],
    ["driving", "驾驶中"],
    ["unknown", "信号未知"],
    ["takeover", "接管"],
  ];
  return (
    <div className={`demo-shell view-${view}`}>
      <header className="studio-header">
        <Mark />
        <span className="studio-divider" />
        <span className="studio-project">
          三屏体验样本 <span>REAL WORLD FIRST / 02</span>
        </span>
        <div className="studio-header-right">
          <span className="demo-badge">
            <i />
            显示 DEMO
          </span>
          <button
            aria-label="查看演示说明"
            className="icon-btn"
            onClick={() => setHelp(!help)}
          >
            <CircleHelp size={20} />
          </button>
          <button
            className="reset-button"
            onClick={() => {
              dispatch({ type: "reset" });
              setSessionKey(k => k + 1);
              setPhonePage("nearby");
              notify("演示状态已重置");
            }}
          >
            <RotateCcw size={15} />
            <span>重置</span>
          </button>
        </div>
      </header>
      <main className="studio-main">
        <div className="studio-heading">
          <div>
            <span className="eyebrow">LESS PRESSURE. MORE NEARBY.</span>
            <h1>回到附近，让相遇有个开始。</h1>
            <p>手机看见附近，中控表达此刻，HUD把数字轻轻放回现实。</p>
          </div>
          <div className="view-switch" aria-label="显示模式">
            {(
              [
                ["phone", "手机 App", Smartphone],
                ["cockpit", "中控屏", Monitor],
                ["hud", "AR-HUD", ScanLine],
                ["both", "三屏对照", LayoutPanelLeft],
              ] as const
            ).map(([v, t, I]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={view === v ? "active" : ""}
              >
                <I size={17} />
                <span>{t}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="workspace">
          <aside className="scenario-rail">
            <div className="rail-title">
              体验目录<span>CLICK TO EXPLORE</span>
            </div>
            {scenarios.map(([num, p, t]) => (
              <button
                key={p}
                className={phonePage === p ? "active" : ""}
                onClick={() => {
                  setPhonePage(p);
                  if (view === "cockpit") setView("both");
                }}
              >
                <span>{num}</span>
                <b>{t}</b>
                {phonePage === p && <ArrowUpRight size={15} />}
              </button>
            ))}
            <div className="rail-note">
              <Sparkles size={19} />
              <p>
                不必擅长社交，
                <br />
                先有一件共同的小事。
              </p>
            </div>
            <div className="rail-foot">
              城市野餐 / CITY PICNIC
              <br />
              交互展示 · 非完整 MVP
            </div>
          </aside>
          <section className="preview-stage">
            <div className="stage-topline">
              <span>
                <i />
                LIVE DESIGN SAMPLE
              </span>
              <span>
                {view === "phone"
                  ? "手机 · 停车场发现与现场操作"
                  : view === "cockpit"
                    ? "中控 · 本车状态与请求处理"
                    : view === "hud"
                      ? "AR-HUD · 实景视频与对象锚点"
                      : "同一附近 · 三种交互密度"}
              </span>
            </div>
            <div className="devices-area">
              {(view === "hud" || view === "both") && (
                <div className="hud-column">
                  <div className="phone-caption">
                    <span>03 / REALITY FIRST</span>
                    <b>数字轻一点，附近真一点。</b>
                  </div>
                  <HUD key={sessionKey} {...props} />
                  <span className="device-footnote">
                    VIDEO AR-HUD · 虚构车卡，非原车身份或光学标定
                  </span>
                </div>
              )}

              {(view === "phone" || view === "both") && (
                <div className="phone-column">
                  <div className="phone-caption">
                    <span>01 / PERSONAL</span>
                    <b>从眼前的车，到愿意聊的人。</b>
                  </div>
                  <Phone key={sessionKey} {...props} />
                  <span className="device-footnote">
                    APP DISPLAY DEMO · 本地演示状态
                  </span>
                </div>
              )}
              {(view === "cockpit" || view === "both") && (
                <div className="cockpit-column">
                  <div className="phone-caption">
                    <span>02 / IN THE CAR</span>
                    <b>先表达自己，再处理一件事。</b>
                  </div>
                  <Cockpit key={sessionKey} {...props} />
                  <div className="cockpit-notes">
                    <span>
                      <ShieldCheck size={15} />
                      不镜像完整人卡；接收人明确切换
                    </span>
                    <span>
                      <Smartphone size={15} />
                      复杂表单接续到手机，不提前占位
                    </span>
                  </div>
                </div>
              )}
              {view === "phone" && (
                <div className="stage-story">
                  <div className="story-index">REAL WORLD FIRST / NEARBY</div>
                  <h2>
                    不是寻找
                    <br />
                    更多的人。
                    <br />
                    <span>
                      是多一点，
                      <br />
                      共同的时刻。
                    </span>
                  </h2>
                  <p>
                    一张痛车卡、一首歌、
                    <br />
                    一段牵绳散步。
                    <br />
                    欣赏、交流或帮一件小事，不必先成为好友。
                  </p>
                  <button onClick={() => setView("both")}>
                    看看三屏如何分工 <ArrowUpRight size={19} />
                  </button>
                  <div className="story-ticket">
                    <span>YOUR PACE, YOUR PLACE</span>
                    <b>安静参加，也算在场。</b>
                    <i className="ticket-star">✳</i>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
        <section className="simulation-bar">
          <div className="simulation-title">
            <Car size={21} />
            <div>
              <b>车辆状态模拟</b>
              <span>不采集真实车况</span>
            </div>
          </div>
          <div className="state-buttons">
            {states.map(([v, t]) => (
              <button
                key={v}
                className={state.vehicle === v ? "active " + v : ""}
                onClick={() => dispatch({ type: "vehicle", value: v })}
              >
                <i />
                {t}
              </button>
            ))}
          </div>
          <label className="binding-toggle">
            <input
              type="checkbox"
              checked={state.bound}
              onChange={e =>
                dispatch({ type: "patch", data: { bound: e.target.checked } })
              }
            />
            <span />
            绑定驾驶者手机
          </label>
          <small>非驻车收屏 · 恢复需主动继续</small>
        </section>
        <footer className="studio-footer">
          <span>
            在场 ZAI CHANG <i> / </i> 让真实相遇，发生在附近。
          </span>
          <span>
            人物、活动、通知、导航与资源均为演示；未接 OEM、实时 AI 或急救服务。
          </span>
        </footer>
      </main>
      {toast && (
        <div className="demo-toast" role="status">
          <CheckCircle2 size={19} />
          <span>{toast}</span>
          <button aria-label="关闭提示" onClick={() => setToast("")}>
            <X size={15} />
          </button>
        </div>
      )}
      {help && (
        <div className="about-popover">
          <button
            aria-label="关闭说明"
            className="icon-btn"
            onClick={() => setHelp(false)}
          >
            <X size={18} />
          </button>
          <h3>这个 Demo 怎么看？</h3>
          <p>
            切换手机、中控、HUD或三屏对照。手机从授权车卡开始，活动保留为次级入口；三屏共用本地状态，不共用全部权限。
          </p>
          <p>
            手机提交请求后，中控「本车中心→请求处理」选择对应示例接收人演练处理。HUD用专注/附近/驻车增强三档；不是BMW原版五档。
          </p>
          <p>
            二维码不发送通知，导航仅模拟回执，AED
            是展示资料，不用于急救。刷新或重置会清除演示。
          </p>
        </div>
      )}
    </div>
  );
}
