import { useId, useState } from "react";
import {
  ArrowRight,
  Camera,
  Car,
  Check,
  Clock3,
  Heart,
  HandHelping,
  MessageCircle,
  MoveHorizontal,
  Music2,
  Palette,
  PencilLine,
  ShieldCheck,
  Smile,
  Sun,
  UserRound,
} from "lucide-react";
import {
  canSee,
  sampleCards,
  type Audience,
  type CardIdentity,
  type CardKind,
} from "./cards";
import { locked, type DemoProps } from "./model";
import {
  digitalStickers,
  getDigitalSticker,
  stickerCategories,
  type DigitalSticker,
  type StickerCategory,
} from "./stickers";
import CarActions from "./CarActions";
import WrapGallery from "./WrapGallery";
import { CarArtwork } from "./UnifiedCard";
import "./cards.css";
import "./social-explore.css";

export type CultureExploreProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
> & {
  onView: (id: string, kind: CardKind, audience: Audience) => void;
};

const themeFilters = ["全部", "角色痛车", "户外旅行"] as const;
type ThemeFilter = (typeof themeFilters)[number];
function cultureTheme(card: CardIdentity): Exclude<ThemeFilter, "全部"> {
  return /Chiikawa|Hello Kitty/.test([card.skin, ...card.features].join(" "))
    ? "角色痛车"
    : "户外旅行";
}
const stickerIcons = {
  distance: MoveHorizontal,
  light: Sun,
  rookie: ShieldCheck,
  smile: Smile,
  heart: Heart,
  music: Music2,
  clock: Clock3,
  camera: Camera,
  help: HandHelping,
};
const categoryNotes: Record<StickerCategory, string> = {
  路上礼貌: "把提醒说得温柔一点，给彼此留出空间。",
  有点好笑: "不一定要很酷，有点好笑也很好。",
  兴趣文化: "喜欢的角色、音乐和小愿望，都是开场白。",
  此刻节奏: "今天赶路，或慢慢来，表达不等于开放联系。",
  身份自述: "仅个人自述，不代表资质认证或服务承诺。",
};

/** Public inspiration is separate from the owner's private card and publication settings. */
export default function CultureExplore({
  state,
  dispatch,
  notify,
  setPhonePage,
  onView,
}: CultureExploreProps) {
  const [filter, setFilter] = useState<ThemeFilter>("全部");
  const [selectedCard, setSelectedCard] = useState("camp-host");
  const [category, setCategory] = useState<StickerCategory>("有点好笑");
  const id = useId();
  const disabled = locked(state, "phone");
  // The vehicle scope passes before reading theme, artwork or sticker fields.
  const publicCards = sampleCards.filter(
    card =>
      !card.resourceOnly &&
      card.id !== "self" &&
      canSee(card.carVisibility, "nearby", false)
  );
  const shown = publicCards.filter(
    card => filter === "全部" || cultureTheme(card) === filter
  );
  const featured = shown.find(card => card.id === selectedCard) ?? shown[0];
  const personVisible = featured
    ? canSee(featured.profileVisibility, "nearby", false)
    : false;
  const publicSticker =
    featured?.stickerPublic && featured.drivingSticker.trim()
      ? getDigitalSticker(featured.drivingSticker)
      : null;
  const templates = digitalStickers.filter(
    sticker => sticker.category === category
  );
  const openCard = (card: CardIdentity, kind: CardKind = "car") => {
    if (!disabled) onView(card.id, kind, "nearby");
  };
  const useSticker = (sticker: DigitalSticker) => {
    if (disabled) {
      notify("请安全驻车并主动恢复后，再编辑车贴。");
      return;
    }
    // Content only: do not alter stickerPublic, carVisibility or discoverability.
    dispatch({ type: "patch", data: { drivingSticker: sticker.text } });
    notify("已更新我的车贴内容，公开权限未改变；可在「看看我的车」核对。");
  };
  const openShop = (themeId: string) => {
    if (disabled) return;
    dispatch({ type: "commerce-select", themeId });
    setPhonePage("shop");
  };

  return (
    <div className="sexplore sexplore-culture">
      <header className="sexplore-header">
        <div>
          <span className="sexplore-eyebrow">A LITTLE BIT OF YOU</span>
          <h2>装扮爱车</h2>
          <p>换一身车衣，贴一句今天的心情。</p>
        </div>
        <button
          type="button"
          className="sexplore-edit-link"
          disabled={disabled}
          onClick={() => setPhonePage("cards")}
        >
          <PencilLine size={15} aria-hidden="true" />
          <span>
            看看我的车<small>车衣、车贴与我的卡</small>
          </span>
        </button>
      </header>

      <section
        className="sexplore-intro sexplore-culture-intro"
        aria-label="主题车与数字车贴"
      >
        <span className="sexplore-mini-label">主题车 × 数字车贴</span>
        <h1>来装扮一下我的车。</h1>
        <p>
          Chiikawa、Hello
          Kitty，或你喜欢的彩绘。先试穿车衣，再决定今天贴哪一句。
        </p>
        <div className="sexplore-tags">
          <span>
            <Palette size={12} aria-hidden="true" />
            角色与兴趣
          </span>
          <span>
            <MessageCircle size={12} aria-hidden="true" />
            幽默与礼貌
          </span>
        </div>
      </section>

      <section className="sexplore-own-theme" aria-label="本车当前装扮">
        <div className="sexplore-own-theme-art">
          <CarArtwork skin={state.skin} compact />
        </div>
        <div className="sexplore-own-theme-info">
          <span className="sexplore-mini-label">我的爱车 · 当前装扮</span>
          <h3>{state.skin}</h3>
          <p>手机与中控用同一身车衣，预览不等于公开。</p>
          <button
            type="button"
            className="sexplore-edit-link"
            disabled={disabled}
            onClick={() => setPhonePage("cards")}
          >
            看看我的车 <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="sexplore-my-together" aria-label="数字装扮与线下贴膜演示入口">
        <button className="sexplore-joined-row" disabled={disabled} onClick={() => openShop("蓝焰竞速")}>
          <Palette size={22} aria-hidden="true" />
          <span>
            <b>试穿喜欢的车衣，再把它带走</b>
            <small>数字车衣、车贴与组合包 · 示例价 ¥9.9 / ¥29 / ¥59</small>
            <em>也能看同款线下方案 · 不真实付款</em>
          </span>
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>

      <section className="sexplore-section" aria-label="为我的车预览与应用车衣">
        <WrapGallery state={state} dispatch={dispatch} notify={notify} onShop={openShop} />
      </section>

      <section className="sexplore-section" aria-labelledby={`${id}-gallery`}>
        <div className="sexplore-heading">
          <h3 id={`${id}-gallery`}>也来看看大家的车</h3>
          <span>公开主题车 · 示例</span>
        </div>
        <div className="sexplore-filters" aria-label="筛选公开主题车">
          {themeFilters.map(value => (
            <button
              type="button"
              key={value}
              aria-pressed={filter === value}
              className={filter === value ? "sexplore-active" : ""}
              onClick={() => setFilter(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <div className="sexplore-theme-strip" aria-label="选择一张公开车卡欣赏">
          {shown.map(card => (
            <button
              type="button"
              key={card.id}
              className={`sexplore-theme-choice ${featured?.id === card.id ? "sexplore-theme-selected" : ""}`}
              aria-pressed={featured?.id === card.id}
              onClick={() => setSelectedCard(card.id)}
            >
              <CarArtwork skin={card.skin} compact />
              <b>{card.carAlias}</b>
              <span>{cultureTheme(card)}</span>
            </button>
          ))}
        </div>
        {featured ? (
          <article className="sexplore-expression-card" key={featured.id}>
            <div className="sexplore-expression-heading">
              <div>
                <span className="sexplore-mini-label">
                  {cultureTheme(featured)} · 公开示例
                </span>
                <h4>{featured.carAlias}</h4>
                <p>
                  {featured.vehicleForm} · {featured.features.join(" / ")}
                </p>
              </div>
              <Car size={19} aria-hidden="true" />
            </div>
            <button
              type="button"
              className="sexplore-expression-art"
              disabled={disabled}
              aria-label={`查看${featured.carAlias}公开车卡`}
              onClick={() => openCard(featured)}
            >
              <CarArtwork skin={featured.skin} />
              <span>
                查看这张车卡 <ArrowRight size={13} aria-hidden="true" />
              </span>
            </button>
            {featured.carNote && (
              <p className="sexplore-car-note">{featured.carNote}</p>
            )}
            {publicSticker && (
              <div className="sexplore-public-sticker">
                <span className="sexplore-mini-label">
                  车主已公开的数字车贴 · {publicSticker.category}
                </span>
                <blockquote>“{publicSticker.text}”</blockquote>
              </div>
            )}
            {personVisible && (
              <section
                className="sexplore-expression-owner"
                aria-label="已公开的成人主人自述"
              >
                <button
                  type="button"
                  className="sexplore-owner-link"
                  disabled={disabled}
                  onClick={() => openCard(featured, "person")}
                >
                  <span
                    className="sexplore-avatar"
                    aria-label="公开主人昵称文字头像"
                  >
                    {Array.from(featured.nickname)[0] || "人"}
                  </span>
                  <span>
                    <b>{featured.nickname}</b>
                    <small>成人主人 · 公开自述</small>
                  </span>
                  <UserRound size={14} aria-hidden="true" />
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
                <p>{featured.bio}</p>
                <div className="sexplore-tags">
                  {featured.hobbies.slice(0, 3).map(hobby => (
                    <span key={hobby}>{hobby}</span>
                  ))}
                </div>
              </section>
            )}
            {featured.carHooks.length > 0 && (
              <div className="sexplore-expression-hooks">
                <span className="sexplore-mini-label">
                  这张车卡，可以从这些聊起
                </span>
                <div className="sexplore-tags">
                  {featured.carHooks.map(hook => (
                    <span key={hook}>{hook}</span>
                  ))}
                </div>
              </div>
            )}
            <CarActions
              state={state}
              dispatch={dispatch}
              notify={notify}
              cardId={featured.id}
            />
          </article>
        ) : (
          <div className="sexplore-empty">
            <Palette size={24} aria-hidden="true" />
            <b>这个主题暂时没有公开车卡</b>
            <button
              type="button"
              className="sexplore-button"
              onClick={() => setFilter("全部")}
            >
              查看全部公开主题
            </button>
          </div>
        )}
        <p className="sexplore-caption">
          仅展示已公开的车辆与独立获准的主人资料，不展示本人私有卡或成员专属样例。
        </p>
      </section>

      <section
        className="sexplore-section sexplore-template-section"
        aria-labelledby={`${id}-stickers`}
      >
        <div className="sexplore-heading">
          <h3 id={`${id}-stickers`}>
            <MessageCircle size={17} aria-hidden="true" />
            选一句数字车贴
          </h3>
          <span>{digitalStickers.length} 句灵感</span>
        </div>
        <p className="sexplore-section-note">
          车贴是表达，不是联系许可。用一句喜欢的，只更新我的内容。
        </p>
        <div className="sexplore-filters" aria-label="按数字车贴表达分类">
          {stickerCategories.map(value => (
            <button
              type="button"
              key={value}
              className={category === value ? "sexplore-active" : ""}
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <p className="sexplore-category-note" aria-live="polite">
          {categoryNotes[category]}
        </p>
        <div className="sexplore-template-list">
          {templates.map(sticker => {
            const Icon = stickerIcons[sticker.symbol];
            const chosen = state.drivingSticker === sticker.text;
            return (
              <article
                className={`sexplore-sticker-template ${chosen ? "sexplore-template-used" : ""}`}
                key={sticker.text}
              >
                <span className="sexplore-sticker-symbol" aria-hidden="true">
                  <Icon size={24} strokeWidth={1.6} />
                </span>
                <div className="sexplore-sticker-content">
                  <span className="sexplore-mini-label">
                    {sticker.category}
                  </span>
                  <h4>{sticker.text}</h4>
                  <div className="sexplore-template-bottom">
                    <span>
                      {chosen ? (
                        <>
                          <Check size={12} aria-hidden="true" />
                          当前内容
                        </>
                      ) : (
                        "数字车贴模板"
                      )}
                    </span>
                    <button
                      type="button"
                      className="sexplore-use-sticker"
                      disabled={disabled}
                      onClick={() => useSticker(sticker)}
                    >
                      用这句车贴 <ArrowRight size={12} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <div className="sexplore-permission-note">
          <ShieldCheck size={16} aria-hidden="true" />
          <p>
            选择模板不会自动公开，也不会改变车卡、位置或联系权限。要调整展示范围，请到「看看我的车」。
          </p>
        </div>
      </section>

      <div className="sexplore-secondary-links" aria-label="装扮爱车的次级入口">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setPhonePage("cards")}
        >
          <PencilLine size={14} aria-hidden="true" />
          编辑我的车贴
          <ArrowRight size={13} aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setPhonePage("credits")}
        >
          <Heart size={14} aria-hidden="true" />
          credits 与小感谢<small>{state.credits}</small>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>
      {disabled && (
        <p className="sexplore-warning" role="status">
          绑定驾驶状态受限，请安全驻车并主动恢复后再互动或编辑。
        </p>
      )}
      <footer className="sexplore-footer">
        主题车为现有插画示意。点赞不生成积分、不自动加好友；赠 credit
        须明确核对对象与理由，所有互动仅为本地演练。
      </footer>
    </div>
  );
}
