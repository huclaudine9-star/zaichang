import { useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { nanoid } from "nanoid";
import { nearbyScopes, scopeCaption, scopeContains } from "./geo";
import {
  allActivities,
  getActivity,
  locked,
  type Activity,
  type DemoProps,
} from "./model";
import { TopicIcon } from "./Visuals";
import "./social-explore.css";

export type GroupComposerProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & { onCreated: (activity: Activity) => void };

const templates = [
  {
    id: "thanksgiving",
    label: "感恩社区感谢",
    title: "写一句感谢，送给社区里的人",
    topic: "节日",
    icon: "gift",
    color: "#F7E8CF",
    condition: "不要求分享私人经历；感谢对象与内容先征询同意。",
  },
  {
    id: "christmas",
    label: "圣诞车内小饰品手作",
    title: "一起做个圣诞车内小饰品",
    topic: "节日",
    icon: "gift",
    color: "#F5E3DD",
    condition:
      "在公共桌面手作；不遮挡视线，不影响气囊及驾驶操作；材料与费用待确认。",
  },
  {
    id: "cricket",
    label: "板球",
    title: "板球入门，一起试着挥一杆",
    topic: "运动",
    icon: "sport",
    color: "#DFECD8",
    condition: "成人自愿参加，可先旁观；场地许可、软球器材与安全距离待确认。",
  },
  {
    id: "padel",
    label: "板式网球",
    title: "约一场板式网球，慢慢上手",
    topic: "运动",
    icon: "sport",
    color: "#DDECEF",
    condition: "成人自愿参加，可先旁观；专业球场预约、球拍与费用待确认。",
  },
  {
    id: "pickle",
    label: "皮克球",
    title: "皮克球新手局，不计输赢",
    topic: "运动",
    icon: "sport",
    color: "#E6EDCF",
    condition:
      "成人自愿参加，按身体状况量力而行；公共球场许可、器材与费用待确认。",
  },
  {
    id: "gaming",
    label: "王者荣耀线下同玩",
    title: "王者荣耀线下同玩，轻松组队",
    topic: "游戏",
    icon: "game",
    color: "#E8E2F6",
    condition: "成人自愿参加，自带手机与网络；不代练、不共享账号，不要求付费。",
  },
];
type Template = (typeof templates)[number];

function shanghaiToday() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
function dateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function startingSchedule(activity?: Activity) {
  const today = shanghaiToday();
  const date = new Date(`${today}T12:00:00`);
  const text = activity?.time ?? "明天 15:00";
  const exact = text.match(/(\d{4}-\d{2}-\d{2})/);
  const monthDay =
    text.match(/(\d{1,2})月(\d{1,2})日/) ??
    text.match(/(?:^|\s)(\d{1,2})[./](\d{1,2})(?:\s|$)/);
  if (exact) {
    const parsed = new Date(`${exact[1]}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) date.setTime(parsed.getTime());
  } else if (monthDay) {
    date.setMonth(Number(monthDay[1]) - 1, Number(monthDay[2]));
  } else if (text.includes("明天")) {
    date.setDate(date.getDate() + 1);
  } else {
    const weekday = text.match(/(?:周|星期)([日天一二三四五六])/);
    if (weekday) {
      const target = "日一二三四五六".indexOf(
        weekday[1] === "天" ? "日" : weekday[1]
      );
      date.setDate(date.getDate() + ((target - date.getDay() + 7) % 7));
    }
  }
  const clock = text.match(/(\d{1,2}):(\d{2})/);
  const time = clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : "15:00";
  if (dateValue(date) < today)
    date.setTime(new Date(`${today}T12:00:00`).getTime());
  if (new Date(`${dateValue(date)}T${time}:00+08:00`).getTime() <= Date.now())
    date.setDate(date.getDate() + 1);
  return { date: dateValue(date), time };
}
function proposedPlace(scope: string, template: Template) {
  const prefix = scope === "上海市" ? "上海市" : nearbyScopes[0];
  if (template.topic === "运动")
    return `${prefix}周边 · 公共运动场（具体球场待确认）`;
  if (template.topic === "游戏")
    return `${prefix}周边 · 公共休憩区（具体场地待确认）`;
  return `${prefix} · 公共活动区（具体桌面待确认）`;
}

export default function GroupComposer({
  state,
  dispatch,
  notify,
  setPhonePage,
  onCreated,
}: GroupComposerProps) {
  const id = useId();
  const submitting = useRef(false);
  const currentScope = state.place;
  const available = allActivities(state).filter(activity =>
    scopeContains(activity.area ?? activity.place, currentScope)
  );
  const firstTemplate =
    templates.find(template =>
      available.some(activity => activity.id === template.id)
    ) ?? templates[0];
  const firstActivity = available.find(
    activity => activity.id === firstTemplate.id
  );
  const initialSchedule = startingSchedule(firstActivity);
  const [templateId, setTemplateId] = useState(firstTemplate.id);
  const [title, setTitle] = useState(
    firstActivity?.title ?? firstTemplate.title
  );
  const [date, setDate] = useState(initialSchedule.date);
  const [time, setTime] = useState(initialSchedule.time);
  const [area, setArea] = useState(currentScope);
  const [place, setPlace] = useState(
    firstActivity?.place ?? proposedPlace(currentScope, firstTemplate)
  );
  const [capacity, setCapacity] = useState(
    String(firstActivity?.capacity ?? 6)
  );
  const [condition, setCondition] = useState(
    firstActivity?.condition ?? firstTemplate.condition
  );
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const disabled = locked(state, "phone");
  const template =
    templates.find(item => item.id === templateId) ?? firstTemplate;
  const sourceActivity = available.find(activity => activity.id === templateId);
  const effectiveArea =
    currentScope === "上海市" && nearbyScopes.some(scope => scope === area)
      ? area
      : currentScope;

  const chooseTemplate = (item: Template) => {
    const source = available.find(
      activity =>
        activity.id === item.id &&
        scopeContains(activity.area ?? activity.place, effectiveArea)
    );
    const schedule = startingSchedule(source);
    setTemplateId(item.id);
    setTitle(source?.title ?? item.title);
    setDate(schedule.date);
    setTime(schedule.time);
    setPlace(source?.place ?? proposedPlace(effectiveArea, item));
    setCapacity(String(source?.capacity ?? 6));
    setCondition(source?.condition ?? item.condition);
    setConsent(false);
    setError("");
  };
  const changeArea = (next: string) => {
    setArea(next);
    const source = available.find(
      activity =>
        activity.id === templateId &&
        scopeContains(activity.area ?? activity.place, next)
    );
    setPlace(source?.place ?? proposedPlace(next, template));
    setConsent(false);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || disabled) return;
    const count = Number(capacity);
    const scheduledAt = new Date(`${date}T${time}:00+08:00`).getTime();
    if (!title.trim() || !place.trim() || !condition.trim() || !date || !time) {
      setError("请补全标题、日期时间、公共地点与参与条件。");
      return;
    }
    if (!Number.isInteger(count) || count < 2 || count > 20) {
      setError("人数上限须为 2–20 的整数，包含本人这 1 位发起人。");
      return;
    }
    if (!Number.isFinite(scheduledAt) || scheduledAt <= Date.now()) {
      setError("请选择尚未到来的日期时间（上海时间）。");
      return;
    }
    if (!consent) {
      setError("请明确确认仅本地演示发布，并由本人作为 1 位发起人参与。");
      return;
    }
    let activityId = `local-${nanoid(12)}`;
    while (getActivity(state, activityId)) activityId = `local-${nanoid(12)}`;
    const activity: Activity = {
      id: activityId,
      title: title.trim(),
      subtitle: `${template.label} · 自发组局`,
      topic: template.topic,
      time: `${date} ${time}`,
      duration: sourceActivity?.duration ?? "60 分钟",
      place: place.trim(),
      area: effectiveArea,
      members: 0,
      capacity: count,
      host: "本次组局人",
      image: "",
      color: template.color,
      icon: template.icon,
      condition: `${condition.trim()} 场地开放、预约、费用与材料待确认；仅本地演示，非真实场地审核。`,
      featured: false,
    };
    submitting.current = true;
    dispatch({ type: "create-activity", activity });
    notify("已保存本地演示组局 · 本人作为 1 位发起人参与，场地待确认");
    onCreated(activity);
  };

  return (
    <div className="sexplore sexplore-composer">
      <header className="sexplore-header">
        <div>
          <span className="sexplore-eyebrow">MAKE A LITTLE PLAN</span>
          <h2>我要组局</h2>
          <p>从一件共同的小事开始，不必很会组织。</p>
        </div>
        <button
          type="button"
          className="sexplore-button sexplore-composer-back"
          onClick={() => setPhonePage("together")}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          返回
        </button>
      </header>
      <div className="sexplore-range">
        <MapPin size={13} aria-hidden="true" />
        <b>{currentScope}</b>
        <span>{scopeCaption(currentScope)}</span>
      </div>
      <p className="sexplore-composer-intro">
        选择主题模板，再写清楚时间、公共地点和参与条件。下面的地点只是提案，未经真实审核。
      </p>
      <form
        className="sexplore-group-form"
        onSubmit={submit}
        aria-describedby={`${id}-scope-note ${id}-consent-note`}
      >
        <fieldset disabled={disabled}>
          <legend>01 / 选个共同主题</legend>
          <div
            className="sexplore-composer-templates"
            aria-label="组局主题模板"
          >
            {templates.map(item => (
              <button
                type="button"
                key={item.id}
                className={
                  templateId === item.id ? "sexplore-template-active" : ""
                }
                aria-pressed={templateId === item.id}
                onClick={() => chooseTemplate(item)}
              >
                <TopicIcon name={item.icon} size={19} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <p className="sexplore-form-hint">
            模板来自当前范围的小邀请；换主题会重填建议内容，请再核对一次。
          </p>
        </fieldset>
        <fieldset disabled={disabled}>
          <legend>02 / 把这场局说清楚</legend>
          <label htmlFor={`${id}-title`}>活动标题</label>
          <input
            id={`${id}-title`}
            value={title}
            onChange={event => {
              setTitle(event.target.value);
              setConsent(false);
            }}
            required
            maxLength={60}
            placeholder="一句话说明想一起做什么"
          />
          <div className="sexplore-form-two">
            <div>
              <label htmlFor={`${id}-date`}>
                <CalendarDays size={13} aria-hidden="true" />
                日期
              </label>
              <input
                id={`${id}-date`}
                type="date"
                value={date}
                min={shanghaiToday()}
                onChange={event => {
                  setDate(event.target.value);
                  setConsent(false);
                }}
                required
              />
            </div>
            <div>
              <label htmlFor={`${id}-time`}>开始时间</label>
              <input
                id={`${id}-time`}
                type="time"
                value={time}
                onChange={event => {
                  setTime(event.target.value);
                  setConsent(false);
                }}
                required
              />
            </div>
          </div>
          <p className="sexplore-form-hint">
            按上海时间填写；活动时长参考模板：
            {sourceActivity?.duration ?? "60 分钟"}。
          </p>
          {currentScope === "上海市" && (
            <>
              <label htmlFor={`${id}-area`}>活动范围</label>
              <select
                id={`${id}-area`}
                value={effectiveArea}
                onChange={event => changeArea(event.target.value)}
              >
                <option value={nearbyScopes[0]}>漕河泾公园附近 · 本地</option>
                <option value="上海市">上海市 · 全市</option>
              </select>
            </>
          )}
          <label htmlFor={`${id}-place`}>
            <MapPin size={13} aria-hidden="true" />
            公共地点
          </label>
          <input
            id={`${id}-place`}
            value={place}
            onChange={event => {
              setPlace(event.target.value);
              setConsent(false);
            }}
            required
            maxLength={100}
            placeholder="公园、公共活动区或具体球场；不填写私人住址"
            aria-describedby={`${id}-scope-note`}
          />
          <p className="sexplore-form-hint" id={`${id}-scope-note`}>
            保存至{effectiveArea}
            。尽量写清集合点；尚未核实的许可、预约或费用请标“待确认”，不填写私人住址或实时车位。
          </p>
          <label htmlFor={`${id}-capacity`}>
            <Users size={13} aria-hidden="true" />
            人数上限
          </label>
          <input
            id={`${id}-capacity`}
            type="number"
            inputMode="numeric"
            min={2}
            max={20}
            step={1}
            value={capacity}
            onChange={event => {
              setCapacity(event.target.value);
              setConsent(false);
            }}
            required
          />
          <p className="sexplore-form-hint">
            2–20 人，含本人这 1 位发起人；不会预造其他人的报名。
          </p>
          <label htmlFor={`${id}-condition`}>参与条件</label>
          <textarea
            id={`${id}-condition`}
            rows={4}
            value={condition}
            onChange={event => {
              setCondition(event.target.value);
              setConsent(false);
            }}
            required
            maxLength={400}
            placeholder="适合谁、需带什么、费用及公共场地规则；未核实的事项标待确认"
          />
        </fieldset>
        <div className="sexplore-permission-note" id={`${id}-consent-note`}>
          <ShieldCheck size={17} aria-hidden="true" />
          <p>
            这不是公开发帖或真实场地预约，只在本次本地演示列表中保存活动。不会修改你的私有资料、公开可见性或自动添加好友；场地仍需核对。
          </p>
        </div>
        <label className="sexplore-group-consent" htmlFor={`${id}-consent`}>
          <input
            id={`${id}-consent`}
            type="checkbox"
            checked={consent}
            disabled={disabled}
            onChange={event => {
              setConsent(event.target.checked);
              setError("");
            }}
            required
          />
          <span>
            我明确同意仅在本地演示中发布这场组局，并由本人作为{" "}
            <b>1 位发起人参与</b>；地点是公共场地提案，尚未经真实审核。
          </span>
        </label>
        {error && (
          <p className="sexplore-form-error" role="alert">
            {error}
          </p>
        )}
        {disabled && (
          <p className="sexplore-warning" role="status">
            绑定驾驶状态受限，请安全驻车并主动恢复后再组局。
          </p>
        )}
        <button
          type="submit"
          className="sexplore-button sexplore-button-primary sexplore-group-submit"
          disabled={disabled || !consent}
        >
          本地演示发布 · 本人作为发起人参与
          <ArrowRight size={15} aria-hidden="true" />
        </button>
        <p className="sexplore-form-hint">
          保存后进入活动详情，可继续核对本次参与状态；重置演示将清除这场组局。
        </p>
      </form>
    </div>
  );
}
