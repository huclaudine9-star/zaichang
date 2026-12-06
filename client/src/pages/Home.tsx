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
    ["01", "nearby", "首页 · 看见附近的车"],
    ["02", "help", "互助 · 附近帮一把"],
    ["03", "together", "结伴 · 一起做点什么"],
    ["04", "cards", "我的车 · 主题与车贴"],
    ["05", "connections", "联系 · 留住一次相遇"],
    ["06", "credits", "credits · 一点感谢"],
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
            <p>先帮一件事，再一起出发。让车成为认识附近的开场。</p>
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
                先帮上一件实际的事。
              </p>
            </div>
            <div className="rail-foot">
              附近互助 / HELP FIRST
              <br />
              帮助 · 结伴 · 表达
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
                  ? "手机 · 附近首页与实际互助"
                  : view === "cockpit"
                    ? "中控 · 我的车与个性表达"
                    : view === "hud"
                      ? "AR-HUD · 实景数字车尾贴"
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
                    AR-HUD · 路上轻量看，停稳再互动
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
                      这辆车是什么样，能帮上什么忙
                    </span>
                    <span>
                      <Smartphone size={15} />
                      结伴与完整交流，接续到手机
                    </span>
                  </div>
                </div>
              )}
              {view === "phone" && (
                <div className="stage-story">
                  <div className="story-index">REAL WORLD FIRST / NEARBY</div>
                  <h2>
                    帮上一件事。
                    <br />
                    再一起出发。
                    <br />
                    <span>
                      原来你也，
                      <br />
                      喜欢这个。
                    </span>
                  </h2>
                  <p>
                    挪车、借工具、取送物资。
                    <br />
                    周末露营、一起带娃。
                    <br />
                    一句好笑的车贴，也能成为开场。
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
            手机先看附近停车场和车辆，点击进入车与主人的合卡。实际互助优先，结伴活动其次，再用车贴与IP表达自己；中控直接展示自己的车，HUD显示前方车的数字车贴。
          </p>
          <p>
            手机提交挪车或物资请求后，中控请求处理选择对应演练接收人回应。已登记、接收请求和实际交付是不同状态；提供物资不表示具有医疗执行资格。
          </p>
          <p>
            所有人物、车型类别、资源与区位都是展示样例；角色痛车为未授权概念素材，不证明真实车型或身份。HUD是人工初始化后离线CSRT视频域跟踪，不是实车配准、身份识别或向后车广播。原片车速、ADAS与来源保留，暂停不代表驻车。
          </p>
          <p>
            二维码不发送真实通知，资源兼容与耗材库存未接入。AED展示不用于急救，紧急情况立即拨打120/119，不等待App；刷新或重置清除演示。
          </p>
        </div>
      )}
    </div>
  );
}
