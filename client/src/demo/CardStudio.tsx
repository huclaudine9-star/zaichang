import { useEffect, useState, type Dispatch, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Car,
  Check,
  Eye,
  HeartHandshake,
  LockKeyhole,
  Package,
  Palette,
  Settings2,
  ShieldCheck,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import type { Action, DemoProps, DemoState } from "./model";
import {
  getCard,
  getOwnCard,
  hasCardMembership,
  isOwnDiscoverable,
  sampleCards,
  skins,
  type Audience,
  type CardKind,
} from "./cards";
import { getSpot, requestAllowed } from "./nearby";
import {
  digitalStickers,
  equipmentOptions,
  stickerCategories,
  type StickerCategory,
} from "./stickers";
import CarActions from "./CarActions";
import UnifiedCard, {
  CarArtwork,
  getUnifiedCardVisibility,
} from "./UnifiedCard";
import "./cards.css";

// Existing homepage and cockpit imports keep working without a migration.
export { CarArtwork, UnifiedCard, getUnifiedCardVisibility };
export type { UnifiedCardProps } from "./UnifiedCard";
export type CardEditorProps = Pick<DemoProps, "state" | "dispatch" | "notify">;
const scopes = ["仅自己", "本次活动成员", "授权公开"];
const lenses: { id: Audience; label: string; icon: typeof Eye }[] = [
  { id: "self", label: "自己", icon: UserRound },
  { id: "nearby", label: "附近", icon: Eye },
  { id: "members", label: "活动成员", icon: Users },
];
const hobbyOptions = ["露营", "音乐", "自然观察", "旅行", "滑雪", "摄影"];
const peopleOptions = [
  "喜欢轻露营的人",
  "愿意慢慢走的人",
  "一起带娃的家长",
  "音乐与贴纸同好",
  "喜欢户外的人",
];
const companionOptions = ["现在走一段", "周末露营", "一起带娃", "暂不结伴"];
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

function ChipEditor({
  label,
  values,
  options,
  onChange,
}: {
  label: string;
  values: string[];
  options: string[];
  onChange: (values: string[]) => void;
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
      <p className="cds-field-note">最多 8 项，按你自己的说法写。</p>
    </div>
  );
}

/** Content editing never changes public, discovery, chat, tool or resource permissions. */
export function CardEditor({ state, dispatch }: CardEditorProps) {
  const patch = (data: Partial<DemoState>) => dispatch({ type: "patch", data });
  const [stickerCategory, setStickerCategory] = useState<StickerCategory>(
    stickerCategories[0]
  );
  const selectedEquipment = state.equipment ?? [];
  return (
    <div className="cds-editor" aria-label="车辆、主人与结伴意愿同页编辑">
      <section className="cds-editor-section" aria-label="车辆主题与说明">
        <div className="cds-section-heading">
          <h3>
            <Palette size={15} aria-hidden="true" />
            先给车一点性格
          </h3>
          <span>车辆主题</span>
        </div>
        <div className="cds-theme-rail" aria-label="车辆主题库，可横向滚动">
          {skins.map(theme => (
            <button
              key={theme.id}
              type="button"
              className={`cds-theme-button ${state.skin === theme.id ? "cds-selected" : ""}`}
              aria-pressed={state.skin === theme.id}
              aria-label={`选择${theme.label}主题`}
              onClick={() => patch({ skin: theme.id })}
            >
              <CarArtwork skin={theme.id} compact />
              <div className="cds-theme-label">
                <b>{theme.label}</b>
                {state.skin === theme.id && (
                  <Check size={13} aria-hidden="true" />
                )}
              </div>
            </button>
          ))}
        </div>
        <Field
          label="车型 / 出行类别"
          note="写短一点就好，例如 SUV、MPV、小车；属于自述。"
        >
          <input
            value={state.vehicleForm}
            maxLength={24}
            placeholder="例如：紧凑 SUV"
            onChange={event => patch({ vehicleForm: event.target.value })}
          />
        </Field>
        <Field label="车辆短说明">
          <textarea
            rows={2}
            value={state.carNote}
            maxLength={100}
            placeholder="例如：后备厢放着折叠椅，周末想去草地坐坐"
            onChange={event => patch({ carNote: event.target.value })}
          />
        </Field>
      </section>

      <section
        className="cds-editor-section"
        aria-label="成人主人与结伴意愿编辑"
      >
        <div className="cds-section-heading">
          <h3>
            <UserRound size={15} aria-hidden="true" />
            再说一点你自己
          </h3>
          <span>成人主人</span>
        </div>
        <Field label="主人昵称">
          <input
            value={state.nickname}
            maxLength={16}
            placeholder="写你的成人昵称"
            onChange={event => patch({ nickname: event.target.value })}
          />
        </Field>
        <Field label="简介">
          <textarea
            rows={3}
            value={state.bio}
            maxLength={160}
            placeholder="不用完整介绍，写一点你的日常就好"
            onChange={event => patch({ bio: event.target.value })}
          />
        </Field>
        <ChipEditor
          label="兴趣"
          values={state.hobbies}
          options={hobbyOptions}
          onChange={hobbies => patch({ hobbies })}
        />
        <ChipEditor
          label="期待认识谁"
          values={state.conversationHooks}
          options={peopleOptions}
          onChange={conversationHooks => patch({ conversationHooks })}
        />
        <div className="cds-chip-editor">
          <span className="cds-field-title">
            <HeartHandshake size={14} aria-hidden="true" /> 结伴意愿
          </span>
          <div className="cds-choice-chips" aria-label="选择明确的结伴意愿">
            {companionOptions.map(intent => (
              <button
                type="button"
                key={intent}
                className={`cds-chip-button ${state.connectionPace === intent ? "cds-selected" : ""}`}
                aria-pressed={state.connectionPace === intent}
                onClick={() => patch({ connectionPace: intent })}
              >
                {state.connectionPace === intent && (
                  <Check size={11} aria-hidden="true" />
                )}
                {intent}
              </button>
            ))}
          </div>
          <Field
            label="结伴意愿补充"
            note="写意愿不等于开放联系，仍须先请求、等你同意。"
          >
            <input
              value={state.connectionPace}
              maxLength={40}
              placeholder="例如：周末露营，各自到达，不赶时间"
              onChange={event => patch({ connectionPace: event.target.value })}
            />
          </Field>
        </div>
        <p className="cds-field-note">
          一起带娃仅由成人监护人表达意愿；不填写儿童姓名、照片、学校或联系方式。
        </p>
      </section>

      <section className="cds-editor-section" aria-label="数字车贴编辑">
        <div className="cds-section-heading">
          <h3>
            <Ticket size={15} aria-hidden="true" />
            一句车贴，表达此刻
          </h3>
          <span>最多 28 字</span>
        </div>
        <div className="cds-sticker-categories" aria-label="数字车贴分类">
          {stickerCategories.map(category => (
            <button
              type="button"
              key={category}
              aria-pressed={stickerCategory === category}
              className={stickerCategory === category ? "cds-selected" : ""}
              onClick={() => setStickerCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div
          className="cds-choice-chips cds-sticker-options"
          aria-label={`${stickerCategory}车贴短句`}
        >
          {digitalStickers
            .filter(sticker => sticker.category === stickerCategory)
            .map(sticker => (
              <button
                type="button"
                key={sticker.text}
                className={`cds-chip-button ${state.drivingSticker === sticker.text ? "cds-selected" : ""}`}
                aria-pressed={state.drivingSticker === sticker.text}
                onClick={() => patch({ drivingSticker: sticker.text })}
              >
                {state.drivingSticker === sticker.text && (
                  <Check size={11} aria-hidden="true" />
                )}
                {sticker.text}
              </button>
            ))}
        </div>
        <Field
          label="定制车贴短句"
          note="选择或修改短句不会自动公开，公开开关在下方设置。"
        >
          <input
            value={state.drivingSticker ?? ""}
            maxLength={28}
            placeholder="写一句路上的礼貌或你的兴趣"
            onChange={event => patch({ drivingSticker: event.target.value })}
          />
        </Field>
      </section>

      <section className="cds-editor-section" aria-label="帮助装备登记">
        <div className="cds-section-heading">
          <h3>
            <Package size={15} aria-hidden="true" />
            我带着的帮助装备
          </h3>
          <span>可多选</span>
        </div>
        <div className="cds-choice-chips" aria-label="帮助装备多选">
          {equipmentOptions.map(equipment => (
            <button
              type="button"
              key={equipment}
              className={`cds-chip-button ${selectedEquipment.includes(equipment) ? "cds-selected" : ""}`}
              aria-pressed={selectedEquipment.includes(equipment)}
              onClick={() =>
                patch({
                  equipment: selectedEquipment.includes(equipment)
                    ? selectedEquipment.filter(item => item !== equipment)
                    : [...selectedEquipment, equipment],
                })
              }
            >
              {selectedEquipment.includes(equipment) && (
                <Check size={11} aria-hidden="true" />
              )}
              {equipment}
            </button>
          ))}
        </div>
        <p className="cds-field-note">
          仅登记自述装备，随车辆可见范围展示；不自动开放资源响应，不承诺设备在位、可取或医疗能力。急救请联系专业救援。
        </p>
      </section>
    </div>
  );
}

export default function CardStudio({
  state,
  dispatch,
  notify,
}: CardEditorProps) {
  const [lens, setLens] = useState<Audience>("self");
  const patch = (data: Partial<DemoState>) => dispatch({ type: "patch", data });
  const own = getOwnCard(state);
  const member = membershipFor(state);
  return (
    <section className="cds cds-studio" aria-label="我的统一卡片编辑器">
      <header className="cds-header">
        <div>
          <span className="eyebrow">MY CARD ATELIER</span>
          <h2>我与我的车，一张卡</h2>
          <p>先遇见车的个性，再认识开车的人。</p>
        </div>
        <span className="cds-header-symbol">
          <Ticket size={22} aria-hidden="true" />
        </span>
      </header>
      <section className="cds-preview" aria-label="合卡实际权限预览">
        <div className="cds-section-heading">
          <h3>我的车，我的表达</h3>
        </div>
        <UnifiedCard card={own} audience="self" hasMembership={member} />
      </section>
      <CardEditor state={state} dispatch={dispatch} notify={notify} />
      <details
        className="cds-glass cds-settings"
        aria-label="高级查看者权限测试"
      >
        <summary>
          <Eye size={16} />
          <span>高级 · 查看者与权限测试</span>
        </summary>
        <div className="cds-section-heading">
          <h3>
            <Eye size={16} aria-hidden="true" />
            换个视角看看
          </h3>
          <span>同一张卡 · 独立授权</span>
        </div>
        <div className="cds-lenses" aria-label="预览查看者身份">
          {lenses.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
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
        <UnifiedCard card={own} audience={lens} hasMembership={member} />
      </details>
      <details
        className="cds-glass cds-privacy cds-settings"
        aria-label="卡片公开与隐私设置"
      >
        <summary>
          <Settings2 size={16} aria-hidden="true" />
          <span>设置 · 公开与隐私</span>
          <span className="cds-settings-hint">独立选择</span>
        </summary>
        <Field label="车辆可见范围">
          <select
            value={state.carVisibility}
            aria-label="车卡可见范围"
            onChange={event => patch({ carVisibility: event.target.value })}
          >
            {scopes.map(scope => (
              <option key={scope}>{scope}</option>
            ))}
          </select>
        </Field>
        <Field label="主人资料可见范围">
          <select
            value={state.profileVisibility}
            aria-label="人卡可见范围"
            onChange={event => patch({ profileVisibility: event.target.value })}
          >
            {scopes.map(scope => (
              <option key={scope}>{scope}</option>
            ))}
          </select>
        </Field>
        <label className="cds-setting-check">
          <input
            type="checkbox"
            checked={state.stickerPublic === true}
            onChange={event => patch({ stickerPublic: event.target.checked })}
          />
          <span>
            <b>车贴短句对外可见</b>
            <small>仍须车辆可见；不开启时，只有自己视角能看到短句。</small>
          </span>
        </label>
        <p className="cds-small">
          一张卡，不是一份合并授权。车辆未开放时整张卡隐藏；车辆可见但主人未开放时，只展示简短占位。内容编辑不会开启被发现、联系、工具或资源许可。
        </p>
        <div className="cds-discovery-status">
          <Eye size={15} aria-hidden="true" />
          <p>
            {isOwnDiscoverable(state)
              ? "当前符合被发现条件：自己的公开卡可出现在附近。"
              : state.carVisibility === "授权公开"
                ? "车辆已公开，但尚未满足被发现条件，不会作为你在附近的在场卡展示。"
                : "车辆尚未授权公开，不会加入附近公开卡。"}
          </p>
        </div>
      </details>
      <details className="cds-glass cds-help" aria-label="卡片帮助与素材说明">
        <summary>
          <ShieldCheck size={16} aria-hidden="true" />
          <span>帮助 · 这张卡的边界</span>
        </summary>
        <p>
          “我的”始终可编辑；附近须车辆公开且满足被发现条件；活动成员须已报名这张卡所属的本次活动。主人资料始终单独授权。
        </p>
        <p>
          车身插画为虚拟主题示意，不证明真实身份、车型或车辆认证。Chiikawa 与
          Hello Kitty 为未授权 IP
          概念演示，其余为二维基础风格；图片不可用时回退为基础插画。无真实定位、精确距离或受访者照片。
        </p>
        <p>
          欣赏、赠
          credits、收藏和填写结伴意愿均不建联。联系、挪车与资源请求仍按各自授权，先请求、等接收人明确回应。
        </p>
      </details>
      <p className="cds-footer-note">
        编辑仅保存在本次本地演示状态中；没有对外发布或身份认证。
      </p>
    </section>
  );
}

function CardActionArea({
  state,
  dispatch,
  notify,
  cardId,
}: CardEditorProps & { cardId: string }) {
  return (
    <>
      <CarActions
        key={cardId}
        cardId={cardId}
        state={state}
        dispatch={dispatch}
        notify={notify}
      />
      {cardId !== "self" && !getSpot(state, cardId) && (
        <div className="cds-unavailable-actions">
          <button
            type="button"
            className="secondary cds-wide"
            disabled
            aria-label="此卡挪车请求未开放"
          >
            <LockKeyhole size={14} aria-hidden="true" />
            挪车请求未开放
          </button>
          <p className="cds-field-note">
            可见不等于开放工具请求，原有动作许可仍独立生效。
          </p>
        </div>
      )}
    </>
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
      !card.resourceOnly &&
      getUnifiedCardVisibility({ card, audience: "nearby" }).carVisible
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
        ? "已取消收藏卡片灵感；不影响交流或联系人。"
        : "已收藏卡片灵感，仅本地记录；没有建联或通知对方。"
    );
  };
  return (
    <section className="cds cds-gallery" aria-label="附近公开的人车合卡">
      <div className="cds-section-heading">
        <div>
          <span className="eyebrow">LITTLE ROOMS NEARBY</span>
          <h2>附近的小客厅</h2>
        </div>
        <Car size={18} aria-hidden="true" />
      </div>
      <p className="cds-small">喜欢同一种车主题，也许能一起走一段。</p>
      <div className="cds-gallery-rail" aria-label="公开合卡，可横向滚动">
        {shown.map(card => {
          const saved = state.savedCars.includes(card.id);
          return (
            <article
              className="cds-gallery-card cds-gallery-unified"
              key={card.id}
            >
              <div className="cds-gallery-card-meta">
                <span>{card.id === "self" ? "我的公开卡" : "合成示例"}</span>
                <span>车辆授权公开</span>
              </div>
              <UnifiedCard card={card} audience="nearby" compact />
              <button
                type="button"
                className="secondary cds-gallery-view"
                aria-label={`查看${card.carAlias || "移动客厅"}的完整合卡`}
                onClick={() => onView(card.id, "car", "nearby")}
              >
                看完整卡片
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <div className="cds-gallery-card-bottom">
                <span>
                  <ShieldCheck size={11} aria-hidden="true" />
                  主人资料单独授权
                </span>
                <button
                  type="button"
                  className={`cds-save ${saved ? "cds-selected" : ""}`}
                  aria-label={`${saved ? "取消收藏" : "收藏"}${card.carAlias || "这张卡"}的灵感，不建联`}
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
              <CardActionArea
                cardId={card.id}
                state={state}
                dispatch={dispatch}
                notify={notify}
              />
            </article>
          );
        })}
      </div>
      {!shown.length && <p className="cds-small">暂时没有可展示的公开卡。</p>}
      {state.carVisibility === "授权公开" && !isOwnDiscoverable(state) && (
        <div className="cds-gallery-explanation">
          <Eye size={15} aria-hidden="true" />
          <p>
            你的车辆已公开，但尚未满足被发现条件，因此没有加入这里。公开授权不代表你正在附近。
          </p>
        </div>
      )}
      <details className="cds-gallery-help">
        <summary>关于示例与素材</summary>
        <p className="cds-provenance">
          除自己编辑的卡片外，均为设计推导的合成示例。车身插画不证明真实身份或车型，IP
          主题为未授权概念演示。无真实定位、精确距离或研究人物资料；收藏只存灵感，不会创建联系人。
        </p>
      </details>
    </section>
  );
}

export function CardViewer({
  state,
  dispatch,
  notify,
  onClose,
}: CardEditorProps & { onClose: () => void }) {
  const card = getCard(state, state.selectedCard);
  const member =
    card.id === "self" ? membershipFor(state) : hasCardMembership(state, card);
  // Legacy cardKind is navigation compatibility data only; never split the card.
  const visibility = getUnifiedCardVisibility({
    card,
    audience: state.cardAudience,
    hasMembership: member,
  });
  const saved = state.savedCars.includes(card.id);
  return (
    <section className="cds cds-viewer" aria-label="人车合卡详情">
      <header className="cds-viewer-header">
        <button
          type="button"
          className="icon-btn"
          aria-label="返回原来的卡片入口"
          onClick={onClose}
        >
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <h2>一张车卡，也认识你</h2>
        <span className="cds-header-symbol">
          <Car size={17} aria-hidden="true" />
        </span>
      </header>
      <div className="cds-viewer-context">
        <Eye size={12} aria-hidden="true" />
        <span>
          {visibility.own ? "我的卡片 · " : "合成示例 · "}
          {lenses.find(lens => lens.id === visibility.audience)?.label ||
            "附近"}
          视角
        </span>
      </div>
      <UnifiedCard
        card={card}
        audience={visibility.audience}
        hasMembership={member}
      />
      {visibility.carVisible && (
        <>
          <button
            type="button"
            className={`secondary cds-wide ${saved ? "cds-saved-button" : ""}`}
            aria-pressed={saved}
            aria-label={`${saved ? "取消收藏" : "收藏"}卡片灵感，不创建联系人`}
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
                  : "已收藏卡片灵感，仅本地记录，没有建联。"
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
          <CardActionArea
            cardId={card.id}
            state={state}
            dispatch={dispatch}
            notify={notify}
          />
        </>
      )}
      {visibility.own && visibility.carVisible && (
        <p className="cds-self-note">
          <UserRound size={14} aria-hidden="true" />
          这是你自己的卡片；不能向自己申请交流、挪车或赠点。
        </p>
      )}
      {!visibility.own &&
        visibility.carVisible &&
        !requestAllowed(state, card.id, "chat") && (
          <p className="cds-field-note">
            联系请求未开放；结伴意愿不是联系授权，挪车与资源事项仍各自判断。
          </p>
        )}
      <details className="cds-viewer-help">
        <summary>合卡的权限与素材说明</summary>
        <p className="cds-footer-note">
          {visibility.own
            ? "自己的内容由你编辑。"
            : "此卡为设计推导的合成示例，非原研究人物。"}
          车辆与主人资料分别授权，不因合卡而合并许可；不提供手机号或儿童账号。虚拟主题图不证明真实身份、车型或车辆认证；IP
          主题为未授权概念演示。
        </p>
      </details>
    </section>
  );
}
