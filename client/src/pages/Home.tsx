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
  primaryPage,
  activities,
  locked,
  type Page,
  type VehicleState,
} from "../demo/model";
import Phone from "../demo/Phone";
import Cockpit from "../demo/Cockpit";
import HUD from "../demo/HUD";
import "../demo/three-screen.css";
import { Mark } from "../demo/Visuals";
import "../demo/cockpit.css";
import "../demo/screen-roles.css";
import ThemeToggle from "../demo/ThemeToggle";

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
    ["01", "nearby", "寻求帮助 · 附近资源"],
    ["02", "together", "一起出去玩 · 一起出发"],
    ["03", "culture", "装扮爱车 · 来看看我的车"],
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
          <ThemeToggle disabled={locked(state, "phone")} />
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
            <p>
              同一辆爱车，同一份行程，同一次求助。手机与中控接续，HUD轻量表达。
            </p>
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
        <section className="screen-roles" aria-label="三屏各自做什么">
          <article
            className={view === "hud" || view === "both" ? "is-active" : ""}
          >
            <ScanLine size={18} />
            <div>
              <h2>HUD · 路上的表达</h2>
              <p>
                车衣化成轻量主题小签，车贴表达今天的节奏。只留短句，不在路上聊天。
              </p>
            </div>
          </article>
          <article
            className={view === "cockpit" || view === "both" ? "is-active" : ""}
          >
            <Monitor size={18} />
            <div>
              <h2>中控 · 我的爱车与此行</h2>
              <p>
                我的爱车、一起出去玩、寻求帮助。驻车换车衣、接手机行程、按车辆问题找帮助。
              </p>
            </div>
          </article>
          <article
            className={view === "phone" || view === "both" ? "is-active" : ""}
          >
            <Smartphone size={18} />
            <div>
              <h2>手机 · 附近与离车后的连接</h2>
              <p>
                寻求帮助、一起出去玩、装扮爱车。发现附近的人与活动，完成报名、借还和交流。
              </p>
            </div>
          </article>
        </section>
        <div className="workspace">
          <aside className="scenario-rail">
            <div className="rail-title">
              体验目录<span>CLICK TO EXPLORE</span>
            </div>
            {scenarios.map(([num, p, t]) => (
              <button
                key={p}
                className={primaryPage(phonePage, state) === p ? "active" : ""}
                onClick={() => {
                  setPhonePage(p);
                  if (view === "cockpit") setView("both");
                }}
              >
                <span>{num}</span>
                <b>{t}</b>
                {primaryPage(phonePage, state) === p && (
                  <ArrowUpRight size={15} />
                )}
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
              求助 · 出去玩 · 装扮爱车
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
                    ? "中控 · 爱车装扮、出去玩与求助"
                    : view === "hud"
                      ? "AR-HUD · 爱车主题与路上状态"
                      : "同一附近 · 三种不同职责"}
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
                    <b>先看能帮什么，直接联系附近的人。</b>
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
                    <b>装扮爱车，安排此行，需要时找帮助。</b>
                  </div>
                  <Cockpit key={sessionKey} {...props} />
                  <div className="cockpit-notes">
                    <span>
                      <ShieldCheck size={15} />
                      与手机共用车衣、行程与求助记录
                    </span>
                    <span>
                      <Smartphone size={15} />
                      完整报名与私聊，接续到手机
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
                    看见一辆痛车，留一句具体欣赏。
                    <br />
                    欢迎问问贴膜，也许再约一次露营。
                  </p>
                  <button
                    onClick={() => {
                      setView("phone");
                      setPhonePageRaw("encounter");
                    }}
                  >
                    演一次完整相遇 <ArrowUpRight size={19} />
                  </button>
                  <button
                    className="story-secondary"
                    onClick={() => {
                      setView("phone");
                      dispatch({ type: "commerce-select", themeId: "蓝焰竞速" });
                      setPhonePageRaw("shop");
                    }}
                  >
                    演一次装扮购买与线下报价 <ArrowUpRight size={15} />
                  </button>
                  <button
                    className="story-secondary"
                    onClick={() => {
                      setView("phone");
                      setPhonePageRaw("gratitude");
                    }}
                  >
                    演一次互助后的感谢 <ArrowUpRight size={15} />
                  </button>
                  <button
                    className="story-secondary"
                    onClick={() => setView("both")}
                  >
                    看看三屏如何分工 <ArrowUpRight size={15} />
                  </button>
                  <div className="story-ticket">
                    <span>YOUR PACE, YOUR PLACE</span>
                    <b>愿意被看见，不必随时被打扰。</b>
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
            人物、订单、门店与活动均为演示；未接支付、真实商家、OEM或急救服务。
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
            手机底部是寻求帮助、一起出去玩、装扮爱车。帮助首页直接联系提供者或扫码挪车；装扮页先看我的当前车衣，再试穿主题或欣赏大家的车，不需要先报名或公开自己的卡。
          </p>
          <p>
            中控默认我的爱车，驻车可换车衣和车贴；一起出去玩接手机里的报名与行程草稿；寻求帮助按电瓶、轮胎、工具等问题找同一批公开提供者。不是三份互不相干的数据。
          </p>
          <p>
            装扮商店可免费试穿、勾选后模拟购买数字权益，再明确应用或申请同款线下报价。金额、门店和订单均为演练，购买不扣credits、不自动公开，也不承诺真实车型兼容或角色商用授权。
          </p>
          <p>
            互助感谢从已确认的普通工具交接开始，归还和问题解决分别记录。可只写谢谢，也可自愿赠1 credit；公开贡献须对应演练角色同意，消费、赠礼和贡献经历不会混成一个等级。
          </p>
          <p>
            手机提交挪车或物资请求后，中控请求处理选择对应演练接收人回应。已登记、接收请求和实际交付是不同状态；提供物资不表示具有医疗执行资格。
          </p>
          <p>
            所有人物、车型类别、资源与区位都是展示样例；角色痛车为未授权概念素材，不证明真实车型或身份。HUD是人工初始化后离线CSRT视频域跟踪，不是实车配准、身份识别或向后车广播。原片车速、ADAS与来源保留，暂停不代表驻车。
          </p>
          <p>
            HUD车衣是轻量主题提示，不把我的装扮套给视频中的其他车。通勤赶时间不要求别人让路，辅助驾驶车贴不是实时车况识别；军人、互助等身份也只作自述，不认证资质或赋予路权。中控行程草稿不等于报名或实际导航。
          </p>
          <p>
            二维码不发送真实通知，资源兼容与真实耗材库存未接入。AED展示不用于急救，紧急情况立即拨打120/119，不等待App；刷新或重置清除演示。
          </p>
        </div>
      )}
    </div>
  );
}
