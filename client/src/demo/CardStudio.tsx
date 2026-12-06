import {
  useEffect,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Car,
  Check,
  ChevronRight,
  Eye,
  HeartHandshake,
  Leaf,
  LockKeyhole,
  MessageCircle,
  Palette,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import type { Action, DemoProps, DemoState } from "./model";
import {
  applyPreset,
  canSee,
  getCard,
  getOwnCard,
  hasCardMembership,
  isOwnDiscoverable,
  presets,
  sampleCards,
  skins,
  type Audience,
  type CardIdentity,
  type CardKind,
} from "./cards";
import { CarVisual } from "./Visuals";
import CarActions from "./CarActions";
import "./cards.css";

type CardProps = Pick<DemoProps, "state" | "dispatch" | "notify">;
const scopes = ["仅自己", "本次活动成员", "授权公开"];
const lenses: { id: Audience; label: string; icon: typeof Eye }[] = [
  { id: "self", label: "自己", icon: UserRound },
  { id: "nearby", label: "附近", icon: Eye },
  { id: "members", label: "活动成员", icon: Users },
];
const featureOptions = [
  "折叠椅",
  "野餐垫",
  "车载音乐",
  "收纳友好",
  "轻装出行",
  "保温杯",
];
const hobbyOptions = ["露营", "音乐", "自然观察", "旅行", "滑雪", "摄影"];
const hookOptions = [
  "周末去哪放空",
  "分享一首歌",
  "轻量露营清单",
  "亲子自然观察",
  "滑雪新手心得",
];
const paceOptions = ["慢慢熟悉", "安静同行", "愿意聊聊"];
const listText = (items: string[]) => items.join("，");
const splitText = (text: string) =>
  [
    ...new Set(
      text
        .split(/[,，、\n]/)
        .map(x => x.trim())
        .filter(Boolean)
    ),
  ].slice(0, 8);
const toggleItem = (items: string[], value: string) =>
  items.includes(value)
    ? items.filter(x => x !== value)
    : [...items, value].slice(0, 8);
const membershipFor = (state: DemoState) =>
  state.registrations.includes(state.selected);
const isIP = (skin: string) =>
  skin === "Chiikawa软萌出走" || skin === "Hello Kitty蝴蝶结";

/** A concept image, never a real vehicle, identity proof, or vehicle-control surface. */
export function CarArtwork({
  skin,
  compact = false,
}: {
  skin: string;
  compact?: boolean;
}) {
  const theme = skins.find(item => item.id === skin);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const image = theme?.image;
  const hasImage = Boolean(image && failedImage !== image);
  return (
    <figure
      className={`cds-artwork ${compact ? "cds-artwork-compact" : ""} ${isIP(skin) ? "cds-artwork-ip" : ""}`}
      style={{ "--cds-theme": theme?.color || "#315ACB" } as CSSProperties}
    >
      <div className="cds-artwork-scene">
        {hasImage ? (
          <img
            src={image!}
            alt={`${theme?.label || skin}：背景与车身的一体化虚拟痛车概念图，非真实车辆`}
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(image!)}
          />
        ) : (
          <div className="cds-artwork-base">
            <span className="cds-scene-sun" aria-hidden="true" />
            <span className="cds-scene-ground" aria-hidden="true" />
            <CarVisual skin={skin} />
          </div>
        )}
        <span className="cds-artwork-mark">
          <Palette size={10} aria-hidden="true" />
          {hasImage ? "概念主题" : "二维基础风格"}
        </span>
      </div>
      <figcaption className="cds-artwork-caption">
        <span>虚拟痛车概念 / 非真实车型</span>
        {isIP(skin) && (
          <span className="cds-ip-note">IP 未授权 · 概念演示</span>
        )}
        {image && !hasImage && <span>主题图暂不可用，显示基础示意</span>}
      </figcaption>
    </figure>
  );
}

function Chips({
  values,
  empty = "可以留白",
}: {
  values: string[];
  empty?: string;
}) {
  return (
    <div className="cds-chips">
      {values.length ? (
        values.map(value => (
          <span className="tag cds-tag" key={value}>
            {value}
          </span>
        ))
      ) : (
        <span className="cds-muted">{empty}</span>
      )}
    </div>
  );
}

function LockedCard({
  kind,
  memberRequired = false,
}: {
  kind: CardKind;
  memberRequired?: boolean;
}) {
  return (
    <div className="cds-locked" role="status">
      <div className="cds-lock-symbol">
        <LockKeyhole size={23} aria-hidden="true" />
      </div>
      <span className="eyebrow">A LITTLE PERSONAL SPACE</span>
      <h3>{kind === "person" ? "人卡未公开" : "车卡在这个视角不可见"}</h3>
      <p>
        {memberRequired
          ? "本次活动成员范围，需要已报名这张卡所属的本次活动才能查看。"
          : "这张卡保留给获得授权的人。另一张卡的公开，不会改变这里的权限。"}
      </p>
      <span className="cds-lock-dots" aria-hidden="true">
        ••• &nbsp; •••• &nbsp; ••
      </span>
    </div>
  );
}

function CardFace({
  card,
  kind,
  visible,
  own = false,
  memberRequired = false,
}: {
  card: CardIdentity;
  kind: CardKind;
  visible: boolean;
  own?: boolean;
  memberRequired?: boolean;
}) {
  // Return before any personal content or artwork enters the DOM.
  if (!visible)
    return <LockedCard kind={kind} memberRequired={memberRequired} />;
  if (kind === "car")
    return (
      <article className="cds-ticket cds-car-ticket">
        <div className="cds-ticket-top">
          <span className="eyebrow">LITTLE MOVING ROOM</span>
          <Car size={16} aria-hidden="true" />
        </div>
        <h3>{card.carAlias || "还没起名的移动客厅"}</h3>
        <p className="cds-ticket-intro">
          {card.vehicleForm || "出行方式，按自己的方式描述"}
        </p>
        <CarArtwork skin={card.skin} />
        <div className="cds-ticket-body">
          <span className="cds-mini-label">一点出行性格</span>
          <Chips values={card.features} empty="没有填写出行特征" />
          {card.carNote && <p className="cds-card-note">{card.carNote}</p>}
          <div className="cds-car-hooks">
            <span className="cds-mini-label">车卡可聊的事</span>
            <Chips values={card.carHooks} empty="暂未留下车卡话题" />
          </div>
          <div className="cds-ticket-stub">
            <Ticket size={13} aria-hidden="true" />
            <span>
              {own ? "我的自述 · 未做车辆认证" : "合成示例 · 非真实车辆档案"}
            </span>
            <span aria-hidden="true">ZC / CAR</span>
          </div>
        </div>
      </article>
    );
  return (
    <article className="cds-ticket cds-person-ticket">
      <div className="cds-ticket-top">
        <span className="eyebrow">A PERSON, NOT A LABEL</span>
        <UserRound size={16} aria-hidden="true" />
      </div>
      <div className="cds-person-heading">
        <span className="cds-avatar" aria-label="文字头像，非人物照片">
          {Array.from(card.nickname || "我")[0]}
        </span>
        <div>
          <span className="cds-mini-label">按自己的节奏出现</span>
          <h3>{card.nickname || "还没取的昵称"}</h3>
        </div>
      </div>
      <p className="cds-person-bio">{card.bio || "不急着自我介绍，也可以。"}</p>
      <span className="cds-mini-label">喜欢的事</span>
      <Chips values={card.hobbies} empty="兴趣可以慢慢填写" />
      <div className="cds-pace">
        <HeartHandshake size={17} aria-hidden="true" />
        <div>
          <span>相处节奏</span>
          <b>{card.pace || "慢慢熟悉"}</b>
        </div>
      </div>
      <div className="cds-person-hooks">
        <span className="cds-mini-label">可以聊的事</span>
        <Chips values={card.hooks} empty="暂未选择话题" />
      </div>
      <div className="cds-ticket-stub">
        <ShieldCheck size={13} aria-hidden="true" />
        <span>{own ? "我编辑的自述" : "设计推导的合成示例"}</span>
        <span aria-hidden="true">ZC / PERSON</span>
      </div>
    </article>
  );
}

function ChipEditor({
  label,
  values,
  options,
  onChange,
  note,
}: {
  label: string;
  values: string[];
  options: string[];
  onChange: (values: string[]) => void;
  note?: string;
}) {
  const [draft, setDraft] = useState(listText(values));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(listText(values));
  }, [values, focused]);
  return (
    <div className="cds-chip-editor">
      <span className="cds-field-title">{label}</span>
      <div className="cds-choice-chips" aria-label={`${label}快捷选择`}>
        {options.map(option => (
          <button
            key={option}
            type="button"
            className={`cds-chip-button ${values.includes(option) ? "cds-selected" : ""}`}
            aria-pressed={values.includes(option)}
            aria-label={`${values.includes(option) ? "取消" : "选择"}${option}`}
            onClick={() => {
              const next = toggleItem(values, option);
              setDraft(listText(next));
              onChange(next);
            }}
          >
            {values.includes(option) && <Check size={11} aria-hidden="true" />}
            {option}
          </button>
        ))}
      </div>
      <label className="field-label cds-inline-field">
        <span className="cds-sr-only">自定义{label}，用逗号分隔</span>
        <input
          value={draft}
          maxLength={160}
          placeholder="也可以自写，用逗号分隔"
          onFocus={() => setFocused(true)}
          onChange={event => {
            setDraft(event.target.value);
            onChange(splitText(event.target.value));
          }}
          onBlur={() => {
            setFocused(false);
            setDraft(listText(values));
          }}
        />
      </label>
      <p className="cds-field-note">
        {note || "最多 8 项，按你自己的说法写。"}
      </p>
    </div>
  );
}

function Field({
  label,
  children,
  note,
}: {
  label: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <label className="field-label cds-field">
      {label}
      {children}
      {note && <span className="cds-field-note">{note}</span>}
    </label>
  );
}

export default function CardStudio({ state, dispatch, notify }: CardProps) {
  const [tab, setTab] = useState<CardKind>("car");
  const [lens, setLens] = useState<Audience>("self");
  const [presetId, setPresetId] = useState(presets[0]?.id || "");
  const patch = (data: Partial<DemoState>) => dispatch({ type: "patch", data });
  const own = getOwnCard(state);
  const member = membershipFor(state);
  const selectedPreset = presets.find(preset => preset.id === presetId);
  const carVisible = canSee(state.carVisibility, lens, member);
  const personVisible = canSee(state.profileVisibility, lens, member);
  const previewKind = tab;
  const otherKind: CardKind = tab === "car" ? "person" : "car";
  return (
    <section className="cds cds-studio" aria-label="我的卡片编辑室">
      <header className="cds-header">
        <div>
          <span className="eyebrow">MY CARD ATELIER</span>
          <h2>我与我的移动客厅</h2>
          <p>一点个性，一点留白。公开由你决定。</p>
        </div>
        <span className="cds-header-symbol">
          <Ticket size={22} aria-hidden="true" />
        </span>
      </header>
      <div className="cds-tabs" role="tablist" aria-label="选择编辑哪张卡">
        {(["car", "person"] as const).map(kind => (
          <button
            key={kind}
            id={`cds-edit-tab-${kind}`}
            role="tab"
            aria-selected={tab === kind}
            aria-controls="cds-edit-panel"
            onClick={() => setTab(kind)}
            className={tab === kind ? "cds-active" : ""}
          >
            {kind === "car" ? (
              <Car size={16} aria-hidden="true" />
            ) : (
              <UserRound size={16} aria-hidden="true" />
            )}
            {kind === "car" ? "我的车卡" : "我的人卡"}
          </button>
        ))}
      </div>

      <section className="cds-preview" aria-label="实际权限预览">
        <div className="cds-section-heading">
          <h3>
            <Eye size={16} aria-hidden="true" />
            换个视角看看
          </h3>
          <span>本地视角预览</span>
        </div>
        <div className="cds-lenses" aria-label="预览查看者身份">
          {lenses.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              aria-pressed={lens === id}
              className={lens === id ? "cds-active" : ""}
              onClick={() => setLens(id)}
            >
              <Icon size={12} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        {lens === "members" && (
          <p className="cds-lens-note">
            {member
              ? "已报名本次活动，按活动成员权限预览。"
              : "尚未报名本次活动，成员范围的内容仍会遮挡。"}
          </p>
        )}
        <CardFace
          card={own}
          kind={previewKind}
          own
          visible={previewKind === "car" ? carVisible : personVisible}
          memberRequired={
            lens === "members" &&
            !member &&
            (previewKind === "car"
              ? state.carVisibility
              : state.profileVisibility) === "本次活动成员"
          }
        />
        <div className="cds-other-card">
          <span>{otherKind === "person" ? "人卡" : "车卡"}独立权限</span>
          <b>
            {(otherKind === "car" ? carVisible : personVisible)
              ? "此视角可见"
              : "此视角不可见"}
          </b>
          <button
            aria-label={`切换到${otherKind === "person" ? "人卡" : "车卡"}预览与编辑`}
            onClick={() => setTab(otherKind)}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section
        className="cds-glass cds-preset-section"
        aria-label="画像启发，不是用户本人"
      >
        <div className="cds-section-heading">
          <h3>
            <Sparkles size={15} aria-hidden="true" />
            找一点灵感
          </h3>
          <span>非本人画像</span>
        </div>
        <p className="cds-small">
          休闲露营、亲子短途、滑雪放空：三种设计推导的生活片段，不是你的身份标签。
        </p>
        <div className="cds-preset-tabs" aria-label="选择画像启发">
          {presets.map(preset => (
            <button
              key={preset.id}
              className={presetId === preset.id ? "cds-selected" : ""}
              aria-pressed={presetId === preset.id}
              onClick={() => setPresetId(preset.id)}
            >
              {preset.title}
            </button>
          ))}
        </div>
        {selectedPreset && (
          <div className="cds-preset-description">
            <Leaf size={16} aria-hidden="true" />
            <p>{selectedPreset.description}</p>
          </div>
        )}
        <button
          className="secondary cds-wide"
          disabled={!selectedPreset}
          aria-label="主动应用所选画像启发，替换卡片文案但保留隐私设置"
          onClick={() => {
            if (!selectedPreset) return;
            const inspiration = applyPreset(selectedPreset.id);
            // Only allow identity content; never copy privacy, discovery, or registrations.
            patch({
              nickname: inspiration.nickname ?? state.nickname,
              bio: inspiration.bio ?? state.bio,
              hobbies: inspiration.hobbies ?? state.hobbies,
              conversationHooks:
                inspiration.conversationHooks ?? state.conversationHooks,
              carConversationHooks:
                inspiration.carConversationHooks ?? state.carConversationHooks,
              connectionPace:
                inspiration.connectionPace ?? state.connectionPace,
              carAlias: inspiration.carAlias ?? state.carAlias,
              vehicleForm: inspiration.vehicleForm ?? state.vehicleForm,
              carFeatures: inspiration.carFeatures ?? state.carFeatures,
              carNote: inspiration.carNote ?? state.carNote,
              skin: inspiration.skin ?? state.skin,
            });
            notify(
              "已应用设计推导的画像启发，可继续编辑；可见范围、被发现状态和报名均未改变。"
            );
          }}
        >
          <Sparkles size={14} aria-hidden="true" />
          用这套启发填入文案
        </button>
        <p className="cds-provenance">
          原画像不是用户本人；内容为设计推导，未使用受访者照片。点击应用才会替换当前文案。
        </p>
      </section>

      <div
        id="cds-edit-panel"
        role="tabpanel"
        aria-labelledby={`cds-edit-tab-${tab}`}
        className="cds-editor"
      >
        {tab === "car" ? (
          <>
            <div className="cds-section-heading">
              <h3>
                <Palette size={15} aria-hidden="true" />
                给它一点性格
              </h3>
              <span>主题库</span>
            </div>
            <div className="cds-theme-rail" aria-label="车卡主题库，可横向滚动">
              {skins.map(theme => (
                <button
                  key={theme.id}
                  className={`cds-theme-button ${state.skin === theme.id ? "cds-selected" : ""}`}
                  aria-pressed={state.skin === theme.id}
                  aria-label={`选择${theme.label}${isIP(theme.id) ? "，IP未授权概念演示" : "二维主题"}`}
                  onClick={() => patch({ skin: theme.id })}
                >
                  <CarArtwork skin={theme.id} compact />
                  <div className="cds-theme-label">
                    <b>{theme.label}</b>
                    {state.skin === theme.id && (
                      <Check size={13} aria-hidden="true" />
                    )}
                  </div>
                  <p>{theme.description}</p>
                </button>
              ))}
            </div>
            <p className="cds-field-note">
              两款 IP
              是未授权概念演示；海岸线、落日信号、青草地保留二维基础风格。只改虚拟卡面，不控制实体车身。
            </p>
            <Field label="移动客厅的别名">
              <input
                value={state.carAlias}
                maxLength={24}
                placeholder="例如：一张折叠椅的周末"
                onChange={e => patch({ carAlias: e.target.value })}
              />
            </Field>
            <Field
              label="车辆 / 出行自述"
              note="可描述出行方式，不做真实车型或车辆认证。"
            >
              <input
                value={state.vehicleForm}
                maxLength={60}
                placeholder="例如：轻装短途，目的地不赶路"
                onChange={e => patch({ vehicleForm: e.target.value })}
              />
            </Field>
            <ChipEditor
              label="出行特征"
              values={state.carFeatures}
              options={featureOptions}
              onChange={carFeatures => patch({ carFeatures })}
              note="只是自选特征，不代表提供装备或撮合搭车。"
            />
            <ChipEditor
              label="车卡想聊的话题"
              values={state.carConversationHooks}
              options={hookOptions}
              onChange={carConversationHooks => patch({ carConversationHooks })}
              note="这套话题只属于车卡，不会读取人卡的私密话题。"
            />
            <Field label="这间小客厅的自述">
              <textarea
                rows={3}
                value={state.carNote}
                maxLength={160}
                placeholder="一段想留在车卡上的话"
                onChange={e => patch({ carNote: e.target.value })}
              />
            </Field>
          </>
        ) : (
          <>
            <div className="cds-section-heading">
              <h3>
                <UserRound size={15} aria-hidden="true" />
                不是标签，是你想说的
              </h3>
              <span>可随时修改</span>
            </div>
            <Field label="昵称">
              <input
                value={state.nickname}
                maxLength={16}
                onChange={e => patch({ nickname: e.target.value })}
              />
            </Field>
            <Field label="关于我的自述">
              <textarea
                rows={3}
                value={state.bio}
                maxLength={160}
                placeholder="不用完整介绍自己，写一点就好"
                onChange={e => patch({ bio: e.target.value })}
              />
            </Field>
            <ChipEditor
              label="兴趣"
              values={state.hobbies}
              options={hobbyOptions}
              onChange={hobbies => patch({ hobbies })}
            />
            <ChipEditor
              label="可以聊的事"
              values={state.conversationHooks}
              options={hookOptions}
              onChange={conversationHooks => patch({ conversationHooks })}
            />
            <Field label="相处节奏" note="不代表必须回应，随时可以不聊。">
              <input
                value={state.connectionPace}
                maxLength={40}
                list="cds-pace-options"
                placeholder="按自己的节奏写"
                onChange={e => patch({ connectionPace: e.target.value })}
              />
              <datalist id="cds-pace-options">
                {paceOptions.map(pace => (
                  <option value={pace} key={pace} />
                ))}
              </datalist>
            </Field>
            <p className="cds-field-note">
              不收集手机号、车牌、精确位置或儿童资料，也不创建儿童账号。
            </p>
          </>
        )}
      </div>

      <section className="cds-glass cds-privacy" aria-label="两张卡分别授权">
        <div className="cds-section-heading">
          <h3>
            <ShieldCheck size={16} aria-hidden="true" />
            两张卡，两个开关
          </h3>
        </div>
        <Field label="车卡可见范围">
          <select
            value={state.carVisibility}
            aria-label="车卡可见范围"
            onChange={e => patch({ carVisibility: e.target.value })}
          >
            {scopes.map(scope => (
              <option key={scope}>{scope}</option>
            ))}
          </select>
        </Field>
        <Field label="人卡可见范围">
          <select
            value={state.profileVisibility}
            aria-label="人卡可见范围"
            onChange={e => patch({ profileVisibility: e.target.value })}
          >
            {scopes.map(scope => (
              <option key={scope}>{scope}</option>
            ))}
          </select>
        </Field>
        <p className="cds-small">
          公开车卡不等于公开人卡，也不等于允许被发现。活动成员仅指你已报名的本次活动成员。
        </p>
        <div className="cds-discovery-status">
          <Eye size={15} aria-hidden="true" />
          <p>
            {isOwnDiscoverable(state)
              ? "当前符合被发现条件：自己的公开车卡可出现在附近。"
              : state.carVisibility === "授权公开"
                ? "车卡已授权公开，但当前未满足被发现条件，不会作为你在附近的在场卡展示。"
                : "车卡尚未授权公开，不会加入附近公开车卡。"}
          </p>
        </div>
      </section>

      <section className="cds-where" aria-label="卡片会出现在哪里">
        <h3>这两张卡，会在哪里出现？</h3>
        <div>
          <UserRound size={15} aria-hidden="true" />
          <p>
            <b>我的 · 编辑室</b>
            <span>自己始终可编辑，外部按各自授权查看。</span>
          </p>
        </div>
        <div>
          <Car size={15} aria-hidden="true" />
          <p>
            <b>附近 · 公开车卡</b>
            <span>车卡公开且满足被发现条件，才加入附近。</span>
          </p>
        </div>
        <div>
          <Users size={15} aria-hidden="true" />
          <p>
            <b>活动 · 成员人卡</b>
            <span>已报名本次活动，再按人卡权限查看。</span>
          </p>
        </div>
        <div>
          <Ticket size={15} aria-hidden="true" />
          <p>
            <b>驻车 · 本人摘要</b>
            <span>中控是本人的简洁摘要，不是对外广播。</span>
          </p>
        </div>
      </section>
      <p className="cds-footer-note">
        编辑仅保存在本次本地演示状态中；没有对外发布或身份认证。
      </p>
    </section>
  );
}

export function CardGallery({
  state,
  dispatch,
  notify,
  onView,
}: {
  state: DemoState;
  dispatch: Dispatch<Action>;
  notify: (s: string) => void;
  onView: (id: string, kind: CardKind, audience: Audience) => void;
}) {
  const own = getOwnCard(state);
  const cards = sampleCards.filter(
    card =>
      card.carVisibility === "授权公开" &&
      canSee(card.carVisibility, "nearby", false)
  );
  const shown = isOwnDiscoverable(state)
    ? [own, ...cards.filter(card => card.id !== own.id)]
    : cards.filter(card => card.id !== own.id);
  const save = (id: string) => {
    const saved = state.savedCars.includes(id);
    dispatch({
      type: "patch",
      data: {
        savedCars: saved
          ? state.savedCars.filter(item => item !== id)
          : [...state.savedCars, id],
      },
    });
    notify(
      saved
        ? "已取消收藏这张车卡灵感；不影响交流或联系人。"
        : "已收藏车卡灵感，仅本地记录；没有建联或通知对方。"
    );
  };
  return (
    <section className="cds cds-gallery" aria-label="附近的公开同好车卡">
      <div className="cds-section-heading">
        <div>
          <span className="eyebrow">LITTLE ROOMS NEARBY</span>
          <h2>附近的小客厅</h2>
        </div>
        <Car size={18} aria-hidden="true" />
      </div>
      <p className="cds-small">先遇见一种出行性格，再决定要不要聊聊。</p>
      <div className="cds-gallery-rail" aria-label="公开车卡，可横向滚动">
        {shown.map(card => {
          const mine = card.id === own.id;
          const saved = state.savedCars.includes(card.id);
          return (
            <article className="cds-gallery-card" key={card.id}>
              <button
                className="cds-gallery-open"
                aria-label={`查看${card.carAlias || "移动客厅"}的公开车卡`}
                onClick={() => onView(card.id, "car", "nearby")}
              >
                <div className="cds-gallery-card-meta">
                  <span>{mine ? "我的公开车卡" : "合成示例"}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
                <CarArtwork skin={card.skin} compact />
                <h3>{card.carAlias || "未命名的移动客厅"}</h3>
                <p>{card.vehicleForm || "按自己的方式出发"}</p>
                <Chips values={card.features.slice(0, 3)} empty="留一点空白" />
              </button>
              <div className="cds-gallery-card-bottom">
                <span>
                  <ShieldCheck size={11} aria-hidden="true" />
                  车卡授权公开
                </span>
                <button
                  className={`cds-save ${saved ? "cds-selected" : ""}`}
                  aria-label={`${saved ? "取消收藏" : "收藏"}${card.carAlias || "这张车卡"}的灵感，不建联`}
                  aria-pressed={saved}
                  onClick={() => save(card.id)}
                >
                  <Bookmark
                    size={13}
                    fill={saved ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  {saved ? "已收藏" : "收藏灵感"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!shown.length && <p className="cds-small">暂时没有可展示的公开车卡。</p>}
      {state.carVisibility === "授权公开" && !isOwnDiscoverable(state) && (
        <div className="cds-gallery-explanation">
          <Eye size={15} aria-hidden="true" />
          <p>
            你的车卡已公开，但当前未满足被发现条件，因此没有加入这里。公开授权不代表你正在附近。
          </p>
        </div>
      )}
      <p className="cds-provenance">
        除自己编辑的卡片外，均为设计推导的合成示例。无真实定位、精确距离或研究人物资料；同一概念图不作为不同身份的真实性证据。收藏只存灵感，不会创建联系人。
      </p>
    </section>
  );
}

function RequestPanel({
  card,
  state,
  dispatch,
  notify,
}: CardProps & { card: CardIdentity }) {
  const [hook, setHook] = useState("");
  const existing = state.cardRequests[card.id];
  const safeHook = card.carHooks.includes(hook) ? hook : "";
  return (
    <section
      className="cds-glass cds-request"
      aria-label="先选一个话题再申请交流"
    >
      <div className="cds-section-heading">
        <h3>
          <MessageCircle size={16} aria-hidden="true" />
          从一件小事聊起
        </h3>
      </div>
      <p className="cds-small">
        选一个对方卡片上写的话题，把回应的节奏留给对方。
      </p>
      <div className="cds-request-hooks">
        {card.carHooks.map(topic => (
          <button
            key={topic}
            className={safeHook === topic ? "cds-selected" : ""}
            aria-pressed={safeHook === topic}
            aria-label={`选择交流话题：${topic}`}
            onClick={() => setHook(topic)}
          >
            <MessageCircle size={12} aria-hidden="true" />
            {topic}
            {safeHook === topic && <Check size={12} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {!card.carHooks.length && (
        <p className="cds-small">这张卡暂未留下话题，不开放空白交流申请。</p>
      )}
      {existing ? (
        <div className="cds-request-pending" role="status">
          <Check size={17} aria-hidden="true" />
          <p>
            <b>本地申请已记下 · 待对方同意</b>
            <span>话题：{existing}</span>
            <span>未真实发送，不会创建联系人。</span>
          </p>
        </div>
      ) : (
        <button
          className="primary cds-wide"
          aria-label="申请交流，仅记录本地状态，未真实发送"
          disabled={!safeHook}
          onClick={() => {
            if (!safeHook) return;
            dispatch({
              type: "patch",
              data: {
                cardRequests: { ...state.cardRequests, [card.id]: safeHook },
              },
            });
            notify(
              "交流申请已在本地演示中记下，待对方同意；未真实发送，也没有创建联系人。"
            );
          }}
        >
          <Send size={14} aria-hidden="true" />
          申请交流 · 先等对方同意
        </button>
      )}
      <p className="cds-provenance">
        本地演示，不会真实发送。申请不等于好友，卡片也不开放手机号或儿童账号。
      </p>
    </section>
  );
}

export function CardViewer({
  state,
  dispatch,
  notify,
  onClose,
}: CardProps & { onClose: () => void }) {
  const card = getCard(state, state.selectedCard);
  const own = card.id === "self";
  // “Self” is an editing lens for one's own identity, never a bypass for sample cards.
  const audience: Audience =
    !own && state.cardAudience === "self" ? "nearby" : state.cardAudience;
  const member = own ? membershipFor(state) : hasCardMembership(state, card);
  const kind = state.cardKind;
  const scope = kind === "car" ? card.carVisibility : card.profileVisibility;
  const visible = canSee(scope, audience, member);
  const requestAllowed =
    kind === "car" &&
    visible &&
    !own &&
    card.carVisibility === "授权公开" &&
    audience !== "self";
  const saved = state.savedCars.includes(card.id);
  return (
    <section
      className="cds cds-viewer"
      aria-label={kind === "car" ? "车卡详情" : "人卡详情"}
    >
      <header className="cds-viewer-header">
        <button
          className="icon-btn"
          aria-label="返回原来的卡片入口"
          onClick={onClose}
        >
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <h2>{kind === "car" ? "一间移动小客厅" : "一个人的相处节奏"}</h2>
        <span className="cds-header-symbol">
          {kind === "car" ? (
            <Car size={17} aria-hidden="true" />
          ) : (
            <UserRound size={17} aria-hidden="true" />
          )}
        </span>
      </header>
      <div className="cds-viewer-context">
        <Eye size={12} aria-hidden="true" />
        <span>
          {own ? "我的卡片 · " : "合成示例 · "}
          {lenses.find(lens => lens.id === audience)?.label || "附近"}视角
        </span>
      </div>
      <CardFace
        card={card}
        kind={kind}
        own={own}
        visible={visible}
        memberRequired={
          audience === "members" && !member && scope === "本次活动成员"
        }
      />
      {kind === "car" && visible && (
        <>
          <button
            className="secondary cds-person-link"
            aria-label="查看独立权限的人卡，不因车卡公开而自动公开"
            onClick={() =>
              dispatch({ type: "patch", data: { cardKind: "person" } })
            }
          >
            <UserRound size={16} aria-hidden="true" />
            <span>
              <b>看人卡</b>
              <small>人卡是否可见，单独决定</small>
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
          <button
            className={`secondary cds-wide ${saved ? "cds-saved-button" : ""}`}
            aria-pressed={saved}
            aria-label={`${saved ? "取消收藏" : "收藏"}车卡灵感，不创建联系人`}
            onClick={() => {
              dispatch({
                type: "patch",
                data: {
                  savedCars: saved
                    ? state.savedCars.filter(id => id !== card.id)
                    : [...state.savedCars, card.id],
                },
              });
              notify(
                saved
                  ? "已取消收藏灵感，不影响交流状态。"
                  : "已收藏车卡灵感，仅本地记录，没有建联。"
              );
            }}
          >
            <Bookmark
              size={14}
              fill={saved ? "currentColor" : "none"}
              aria-hidden="true"
            />
            {saved ? "已收藏灵感" : "只收藏灵感，不建联"}
          </button>
        </>
      )}
      {kind === "person" && (
        <button
          className="secondary cds-wide"
          aria-label="返回独立权限的车卡"
          onClick={() => dispatch({ type: "patch", data: { cardKind: "car" } })}
        >
          <Car size={15} aria-hidden="true" />
          返回车卡
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
      {kind === "car" && visible && (
        <CarActions
          key={card.id}
          cardId={card.id}
          state={state}
          dispatch={dispatch}
          notify={notify}
        />
      )}
      {own && visible && (
        <p className="cds-self-note">
          <UserRound size={14} aria-hidden="true" />
          这是你自己的卡片，可以预览；不能向自己申请交流。
        </p>
      )}
      {!own && visible && kind === "car" && !requestAllowed && (
        <p className="cds-small">
          交流申请只在可见的授权公开车卡上开放。成员可见不等于对附近公开。
        </p>
      )}
      <p className="cds-footer-note">
        {own
          ? "自己的内容由你编辑。"
          : "此卡为设计推导的合成示例，非原研究人物。"}
        人卡与车卡分别授权；未使用受访者照片，不提供手机号或儿童账号。概念图不证明真实身份、车型或车辆认证。
      </p>
    </section>
  );
}
