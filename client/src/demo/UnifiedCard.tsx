import { useState, type CSSProperties } from "react";
import {
  Car,
  HeartHandshake,
  LockKeyhole,
  MessageCircle,
  Package,
  UserRound,
} from "lucide-react";
import { canSee, skins, type Audience, type CardIdentity } from "./cards";
import { getDigitalSticker } from "./stickers";
import { CarVisual } from "./Visuals";
import type { DemoState } from "./model";
import ContributionSummary from "./ContributionSummary";

export type UnifiedCardProps = {
  card: CardIdentity;
  audience: Audience;
  hasMembership?: boolean;
  compact?: boolean;
  state?: DemoState;
};

/** The self lens belongs only to the actual self card, never to a sample. */
export function getUnifiedCardVisibility({
  card,
  audience,
  hasMembership = false,
}: Pick<UnifiedCardProps, "card" | "audience" | "hasMembership">) {
  const own = card.id === "self";
  const safeAudience = !own && audience === "self" ? "nearby" : audience;
  const carVisible = canSee(card.carVisibility, safeAudience, hasMembership);
  return {
    own,
    audience: safeAudience,
    carVisible,
    personVisible:
      carVisible && canSee(card.profileVisibility, safeAudience, hasMembership),
    stickerVisible:
      carVisible &&
      ((own && safeAudience === "self") || card.stickerPublic === true),
  };
}

/** Decorative card artwork only; image provenance is explained once in Help. */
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
      className={`cds-artwork ${compact ? "cds-artwork-compact" : ""}`}
      style={{ "--cds-theme": theme?.color || "#315ACB" } as CSSProperties}
    >
      <div className="cds-artwork-scene">
        {hasImage ? (
          <img
            src={image!}
            alt={`${theme?.label || skin}主题车身与场景插画`}
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(image!)}
          />
        ) : (
          <div
            className="cds-artwork-base"
            role="img"
            aria-label={`${theme?.label || skin}主题车辆基础插画`}
          >
            <span className="cds-scene-sun" aria-hidden="true" />
            <span className="cds-scene-ground" aria-hidden="true" />
            <div aria-hidden="true" className="cds-car-fallback">
              <CarVisual skin={skin} />
            </div>
          </div>
        )}
      </div>
    </figure>
  );
}

export function CardChips({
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

const shortText = (value: string, limit: number) =>
  Array.from(value).slice(0, limit).join("");
const themeTitle = (skin: string) =>
  skin === "Chiikawa软萌出走"
    ? "Chiikawa 痛车"
    : skin === "Hello Kitty蝴蝶结"
      ? "Hello Kitty 痛车"
      : `${skin || "我的"}主题`;
// Old synthetic sample copy described a pace, not a concrete companion activity.
// This adapter adds that scenario without changing any public or action permission.
const sampleCompanionship: Record<string, string> = {
  "camp-host": "周末露营",
  "family-host": "一起带娃",
  "snow-host": "现在走一段",
  "dog-host": "现在走一段",
};
function companionIntent(card: CardIdentity) {
  if (/现在走一段|周末露营|一起带娃|暂不结伴/.test(card.pace)) return card.pace;
  return sampleCompanionship[card.id] || card.pace.trim() || "尚未选择结伴意愿";
}

/** Mounted only after the independent profile permission has passed. */
function OwnerProfile({
  card,
  compact,
}: {
  card: CardIdentity;
  compact: boolean;
}) {
  const legacyQuestions =
    card.hooks.length > 0 && card.hooks.every(hook => /[?？]/.test(hook));
  const expectedPeople = legacyQuestions
    ? [
        card.hobbies.length
          ? `也喜欢${card.hobbies.slice(0, 3).join("、")}的同好`
          : "愿意轻松相处的同好",
      ]
    : card.hooks;
  const intent = companionIntent(card);
  return (
    <section className="cds-owner-profile" aria-label="成人主人与结伴意愿">
      <div className="cds-person-heading">
        <span className="cds-avatar" aria-label="主人昵称文字头像">
          {Array.from(card.nickname || "我")[0]}
        </span>
        <div>
          <span className="cds-mini-label">成人主人 · 自述</span>
          <h3>{card.nickname || "还没取的昵称"}</h3>
        </div>
        <UserRound size={15} aria-hidden="true" />
      </div>
      <p className="cds-person-bio">{card.bio || "不急着自我介绍，也可以。"}</p>
      <span className="cds-mini-label">兴趣</span>
      <CardChips
        values={compact ? card.hobbies.slice(0, 3) : card.hobbies}
        empty="兴趣可以慢慢填写"
      />
      <div className="cds-person-hooks">
        <span className="cds-mini-label">期待认识谁</span>
        <CardChips
          values={compact ? expectedPeople.slice(0, 2) : expectedPeople}
          empty="还没写下想认识谁"
        />
      </div>
      <div className="cds-pace">
        <HeartHandshake size={17} aria-hidden="true" />
        <div>
          <span>想一起做什么 · 结伴意愿</span>
          <b>{intent}</b>
          {!compact && card.pace && card.pace !== intent && (
            <p className="cds-intent-note">{card.pace}</p>
          )}
        </div>
      </div>
      {!compact && legacyQuestions && (
        <div className="cds-person-hooks">
          <span className="cds-mini-label">也可以从这些聊起</span>
          <CardChips values={card.hooks} />
        </div>
      )}
    </section>
  );
}

export default function UnifiedCard({
  card,
  audience,
  hasMembership = false,
  compact = false,
  state,
}: UnifiedCardProps) {
  const visibility = getUnifiedCardVisibility({
    card,
    audience,
    hasMembership,
  });
  // Return before accessing artwork, vehicle copy, sticker text or owner content.
  if (!visibility.carVisible) {
    const memberRequired =
      visibility.audience === "members" &&
      !hasMembership &&
      card.carVisibility === "本次活动成员";
    return (
      <div className="cds-locked" role="status">
        <div className="cds-lock-symbol">
          <LockKeyhole size={23} aria-hidden="true" />
        </div>
        <h3>这张卡在这个视角不可见</h3>
        <p>
          {memberRequired
            ? "需要已报名这张卡所属的本次活动，才能查看成员范围的内容。"
            : "车辆尚未向这个视角开放，车辆和主人资料都不会展示。"}
        </p>
      </div>
    );
  }
  const sticker =
    visibility.stickerVisible && card.drivingSticker
      ? getDigitalSticker(card.drivingSticker)
      : null;
  return (
    <article
      className={`cds-ticket cds-unified-card ${compact ? "cds-unified-compact" : ""}`}
      aria-label="车辆主题与主人合卡"
    >
      <div className="cds-unified-heading">
        <div>
          <span className="eyebrow">A CAR, A PERSON, A LITTLE COMPANY</span>
          <h3>{themeTitle(card.skin)}</h3>
          <p className="cds-vehicle-line">
            <span>{shortText(card.vehicleForm || "车型暂不公开", 24)}</span>
            {card.carAlias && <span>{shortText(card.carAlias, 24)}</span>}
          </p>
        </div>
        <Car size={19} aria-hidden="true" />
      </div>
      <CarArtwork skin={card.skin} compact={compact} />
      {card.carNote && (
        <p className="cds-unified-car-note">
          {shortText(card.carNote, compact ? 72 : 100)}
        </p>
      )}
      {(card.equipment ?? []).length > 0 && (
        <section
          className="cds-equipment-summary"
          aria-label="能帮上忙的自述装备"
        >
          <div className="cds-help-heading">
            <Package size={16} aria-hidden="true" />
            <h4>能帮上忙</h4>
            <span>装备自述</span>
          </div>
          <CardChips values={card.equipment} />
          <p>是否在位、可提供与取送方式，先请求再核对。</p>
        </section>
      )}
      {visibility.personVisible ? (
        <>
          <OwnerProfile card={card} compact={compact} />
          {state && (
            <ContributionSummary state={state} actor={card.id} audience={visibility.audience} compact={compact} />
          )}
        </>
      ) : (
        <p className="cds-owner-private" role="status">
          <LockKeyhole size={13} aria-hidden="true" />
          主人资料未向此视角公开。
        </p>
      )}
      {sticker && (
        <div className="cds-digital-sticker" aria-label="数字车贴">
          <MessageCircle size={13} aria-hidden="true" />
          <span>{shortText(sticker.text, 28)}</span>
        </div>
      )}
      {!compact && card.carHooks.length > 0 && (
        <div className="cds-unified-car-hooks">
          <span className="cds-mini-label">车辆主题可以聊</span>
          <CardChips values={card.carHooks} />
        </div>
      )}
    </article>
  );
}
