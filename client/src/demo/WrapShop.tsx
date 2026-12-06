import { useState } from "react";
import { ArrowLeft, Check, LockKeyhole, ShoppingBag } from "lucide-react";
import { skins } from "./cards";
import { CarArtwork } from "./UnifiedCard";
import type { Activity, DemoProps } from "./model";
import {
  canApplyTheme,
  canPurchaseProduct,
  commerceCatalog,
  commerceLocked,
  commerceThemes,
  formatCents,
  hasDigitalRight,
  isPaidTheme,
  offlinePlans,
  offlineReferenceCents,
  offlineSlots,
  reduceCommerceAction,
  type CommerceAction,
} from "./commerce";
import "./cards.css";
import "./commerce.css";

type CommerceProps = Pick<DemoProps, "state" | "dispatch" | "notify">;

/** Dispatches the same guarded action exercised by the state-machine tests. */
export function submitCommerceAction(
  { state, dispatch, notify }: CommerceProps,
  action: CommerceAction,
  message: string
) {
  if (reduceCommerceAction(state, action) === state) return false;
  dispatch(action);
  notify(message);
  return true;
}

export function DigitalThemePanel({
  state,
  dispatch,
  notify,
  themeId,
  previewed = false,
}: CommerceProps & { themeId: string; previewed?: boolean }) {
  const theme = skins.find(item => item.id === themeId);
  const products = commerceCatalog.filter(item => item.themeId === themeId);
  const [tried, setTried] = useState(previewed);
  const [detail, setDetail] = useState(false);
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [consent, setConsent] = useState(false);
  const product = products.find(item => item.id === productId) ?? products[0];
  const disabled = commerceLocked(state);
  const hasWrap = hasDigitalRight(state, themeId, "wrap");
  const hasStickers = hasDigitalRight(state, themeId, "stickers");
  const orders = state.commerce.orders.filter(
    order => order.themeId === themeId
  );
  const props = { state, dispatch, notify };
  if (!theme) return null;

  const applyWrap = () => {
    if (!canApplyTheme(state, themeId) || state.skin === themeId) return;
    dispatch({ type: "patch", data: { skin: themeId } });
    notify("已明确应用数字车衣；只更新本次车衣，未公开资料或改变其他权限。");
  };

  return (
    <section
      className="commerce-theme"
      aria-label={`${theme.label}数字商品演练`}
    >
      <p className="commerce-kicker">先试穿，再决定 · 不真实付款</p>
      {!tried ? (
        <button
          type="button"
          className="commerce-primary"
          disabled={disabled}
          onClick={() => {
            if (!commerceLocked(state)) setTried(true);
          }}
        >
          免费试穿{theme.label}
        </button>
      ) : (
        <>
          <div className="commerce-preview">
            <CarArtwork skin={themeId} />
          </div>
          <p className="commerce-note">免费试穿中 · 尚未应用，也未创建订单</p>
          <button
            type="button"
            className="commerce-secondary"
            disabled={disabled}
            aria-expanded={detail}
            onClick={() => {
              if (!commerceLocked(state)) setDetail(value => !value);
            }}
          >
            {detail ? "收起商品详情" : "查看商品详情与数字权益"}
          </button>
        </>
      )}
      {tried &&
        detail &&
        (product ? (
          <div className="commerce-details">
            <h4>{theme.label} · 风格候选商品</h4>
            <p>
              非角色风格的定价与授权演练，商业授权待核实；不是已经获许可或正在出售的真实商品。
            </p>
            <div
              className="commerce-product-options"
              role="group"
              aria-label="选择演练商品"
            >
              {products.map(item => (
                <button
                  type="button"
                  key={item.id}
                  disabled={disabled}
                  aria-pressed={product.id === item.id}
                  onClick={() => {
                    if (!commerceLocked(state)) {
                      setProductId(item.id);
                      setConsent(false);
                    }
                  }}
                >
                  <span>
                    {item.kind === "wrap"
                      ? "数字车衣"
                      : item.kind === "stickers"
                        ? "原创风格车贴包"
                        : "车衣＋配套车贴"}
                  </span>
                  <b>¥{formatCents(item.priceCents)}</b>
                </button>
              ))}
            </div>
            <dl className="commerce-facts">
              <div>
                <dt>数字用途</dt>
                <dd>
                  本Demo通用数字车模、本人车卡及按原权限可见的平台展示。车贴包是静态短句「
                  {product.stickerText}
                  」与风格符号预览，不含实体贴纸、下载或转售许可。
                </dd>
              </div>
              <div>
                <dt>期限</dt>
                <dd>仅本次本地演练会话；刷新或重置即清空，不承诺永久权益。</dd>
              </div>
              <div>
                <dt>适用与边界</dt>
                <dd>
                  不承诺真实车型、OEM中控或HUD兼容，不提供实体施工文件；数字使用许可与线下制作许可须分别核实。
                </dd>
              </div>
              <div>
                <dt>售后</dt>
                <dd>
                  无真实收款、发货、退款或内容更新承诺；实际销售前须确认授权、交付、更新与退款规则。
                </dd>
              </div>
            </dl>
            <label className="commerce-consent">
              <input
                type="checkbox"
                checked={consent}
                disabled={disabled}
                onChange={event => setConsent(event.target.checked)}
              />
              <span>
                我已阅读并同意仅驻车演练，价格与授权待核实；只创建本地订单和数字权益，不真实付款、不扣credits，购买不会自动应用或公开。
              </span>
            </label>
            <button
              type="button"
              className="commerce-primary"
              disabled={
                disabled || !consent || !canPurchaseProduct(state, product)
              }
              onClick={() =>
                submitCommerceAction(
                  props,
                  {
                    type: "commerce-purchase",
                    productId: product.id,
                    priceCents: product.priceCents,
                    consent,
                  },
                  "已创建本地演练订单和数字权益；未真实付款、未扣credits，尚未应用。"
                )
              }
            >
              模拟购买 · ¥{formatCents(product.priceCents)}
            </button>
            {product.rights.some(right =>
              hasDigitalRight(state, themeId, right)
            ) && (
              <p className="commerce-note">
                已有相同权益，不再重复下单；含重叠权益的组合也不重复购买。
              </p>
            )}
          </div>
        ) : (
          <p className="commerce-warning">
            此款仅保留免费概念体验，角色或素材商业授权未经核实，不售卖，也不提供线下制作意向。
          </p>
        ))}
      {(orders.length > 0 || !isPaidTheme(themeId)) && tried && (
        <section className="commerce-owned" aria-label="本地订单与数字权益">
          <h4>
            <Check size={14} aria-hidden="true" />
            {orders.length ? "本地演练订单与权益" : "免费概念／基础体验"}
          </h4>
          {orders.map(order => (
            <p key={order.id}>
              {order.id} · {order.label} · ¥{formatCents(order.priceCents)} ·
              模拟完成，未实付
            </p>
          ))}
          {isPaidTheme(themeId) && (
            <p>
              车衣权益：{hasWrap ? "本次已获得" : "尚未获得"} · 车贴权益：
              {hasStickers ? "本次已获得" : "尚未获得"}
            </p>
          )}
          <button
            type="button"
            className="commerce-primary"
            disabled={
              disabled ||
              !canApplyTheme(state, themeId) ||
              state.skin === themeId
            }
            onClick={applyWrap}
          >
            {state.skin === themeId ? "这款车衣已应用" : "明确应用这款数字车衣"}
          </button>
          {hasStickers && (
            <button
              type="button"
              className="commerce-secondary"
              disabled={
                disabled || state.drivingSticker === products[0]?.stickerText
              }
              onClick={() =>
                submitCommerceAction(
                  props,
                  {
                    type: "commerce-apply-sticker",
                    productId: products.find(item => item.kind === "stickers")!
                      .id,
                  },
                  "已明确应用车贴短句，公开权限保持原样。"
                )
              }
            >
              明确应用配套车贴短句
            </button>
          )}
          <p className="commerce-note">
            应用车衣只改skin；应用短句只改车贴内容。昵称、装备、可见范围、报名和独立许可保持原样。
          </p>
        </section>
      )}
    </section>
  );
}

export function OfflineThemePanel({
  state,
  dispatch,
  notify,
  themeId,
}: CommerceProps & { themeId: string }) {
  const [planId, setPlanId] = useState(offlinePlans[0].id);
  const [vehicleModel, setVehicleModel] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [consent, setConsent] = useState(false);
  const disabled = commerceLocked(state);
  const plan = offlinePlans.find(item => item.id === planId)!;
  if (!isPaidTheme(themeId)) return null;
  const requests = state.commerce.offlineRequests.filter(
    item => item.themeId === themeId
  );
  const active = requests.some(
    item => item.planId === planId && item.status === "requested"
  );
  const submit = (action: CommerceAction, message: string) =>
    submitCommerceAction({ state, dispatch, notify }, action, message);
  return (
    <section className="commerce-offline" aria-label={`${themeId}同款线下方案`}>
      <p className="commerce-kicker">这套装扮，现实中怎么贴？</p>
      <h3>同款线下 · 上海虚构方案</h3>
      <p>
        两个独立方案均非真实门店、合作方或可预约库存；不需要先购买数字版。角色概念不承接制作。
      </p>
      <div
        className="commerce-plan-options"
        role="group"
        aria-label="选择虚构线下方案"
      >
        {offlinePlans.map(item => (
          <button
            type="button"
            key={item.id}
            disabled={disabled}
            aria-pressed={planId === item.id}
            onClick={() => {
              if (!commerceLocked(state)) {
                setPlanId(item.id);
                setConsent(false);
              }
            }}
          >
            {item.title}
          </button>
        ))}
      </div>
      <dl className="commerce-facts">
        <div>
          <dt>区域／范围</dt>
          <dd>
            {plan.area} · {plan.scope}
          </dd>
        </div>
        <div>
          <dt>候选车型</dt>
          <dd>
            {plan.models.join("、")}
            ，年款、尺寸与车漆均待适配，不表示任何实车已兼容。
          </dd>
        </div>
        <div>
          <dt>材料／工期</dt>
          <dd>
            {plan.material}。{plan.duration}
          </dd>
        </div>
        <div>
          <dt>分项示例费用</dt>
          <dd>
            设计／授权适配 ¥{formatCents(plan.designCents)} ＋ 材料 ¥
            {formatCents(plan.materialCents)} ＋ 施工／车型适配 ¥
            {formatCents(plan.laborCents)}；合计参考 ¥
            {formatCents(offlineReferenceCents(plan))}，不是报价或平台收入。
          </dd>
        </div>
        <div>
          <dt>售后责任</dt>
          <dd>{plan.aftercare}</dd>
        </div>
      </dl>
      <p className="commerce-warning">
        图片不是施工文件。数字版不包含实体制作授权；须先核实图案生产许可、车型、材料、车漆与当地外观变更要求，再由实际履约方另行报价。
      </p>
      <label className="commerce-field">
        明确候选车型
        <select
          value={vehicleModel}
          disabled={disabled}
          onChange={event => {
            setVehicleModel(event.target.value);
            setConsent(false);
          }}
        >
          <option value="">请选择车型</option>
          {plan.models.map(model => (
            <option key={model}>{model}</option>
          ))}
        </select>
      </label>
      <label className="commerce-field">
        意向时间（演练，非确认档期）
        <select
          value={preferredTime}
          disabled={disabled}
          onChange={event => {
            setPreferredTime(event.target.value);
            setConsent(false);
          }}
        >
          <option value="">请选择意向时间</option>
          {offlineSlots.map(slot => (
            <option key={slot}>{slot}</option>
          ))}
        </select>
      </label>
      <label className="commerce-consent">
        <input
          type="checkbox"
          checked={consent}
          disabled={disabled}
          onChange={event => setConsent(event.target.checked)}
        />
        <span>
          我已核对车型与时间，同意仅驻车记录本地报价／预约意向；未联系真实门店、未确认制作授权或档期，不支付任何费用。
        </span>
      </label>
      <button
        type="button"
        className="commerce-primary"
        disabled={
          disabled || !vehicleModel || !preferredTime || !consent || active
        }
        onClick={() =>
          submit(
            {
              type: "commerce-offline-request",
              themeId,
              planId,
              vehicleModel,
              preferredTime,
              consent,
            },
            "本地线下意向已记录，未向门店发送、未确认档期，也未付款。"
          )
        }
      >
        {active ? "此方案已有待核对意向" : "记录报价／预约意向（演练）"}
      </button>
      <section className="commerce-records" aria-label="我的线下意向">
        <h4>我的同款线下意向 · {requests.length}</h4>
        {!requests.length && <p>还没有意向，数字购买与线下意向彼此独立。</p>}
        {requests.map(request => (
          <article key={request.id}>
            <b>
              {offlinePlans.find(item => item.id === request.planId)?.title}
            </b>
            <p>
              {request.id} · {request.vehicleModel} · {request.preferredTime}
            </p>
            <p>
              分项合计参考 ¥{formatCents(request.referenceCents)} ·{" "}
              {request.status === "requested"
                ? "已记录，待核对（非门店确认）"
                : "已取消"}
            </p>
            {request.status === "requested" && (
              <button
                type="button"
                className="commerce-secondary"
                disabled={disabled}
                onClick={() =>
                  submit(
                    { type: "commerce-offline-cancel", id: request.id },
                    "已取消本地线下意向；没有实际费用或门店预约需要撤销。"
                  )
                }
              >
                取消这条线下意向
              </button>
            )}
          </article>
        ))}
      </section>
    </section>
  );
}

export default function WrapShop({
  state,
  dispatch,
  notify,
  setPhonePage,
}: Pick<DemoProps, "state" | "dispatch" | "notify" | "setPhonePage">) {
  const themeId = state.commerce.selectedTheme;
  const disabled = commerceLocked(state);
  return (
    <div className="commerce-shop">
      <header className="commerce-heading">
        <span className="commerce-kicker">WRAP STUDIO / DEMO</span>
        <h2>
          <ShoppingBag size={20} aria-hidden="true" />
          爱车装扮商店
        </h2>
        <p>喜欢先试穿，购买和应用分开。</p>
      </header>
      <p className="commerce-warning">
        仅驻车演练 · 无真实付款 · 无商业授权承诺 · 刷新即清空本地记录
      </p>
      {disabled && (
        <p className="commerce-warning" role="status">
          <LockKeyhole size={14} aria-hidden="true" />
          请安全驻车并主动恢复，才可继续试穿、购买、应用或提交／取消意向。
        </p>
      )}
      <div
        className="commerce-theme-switch"
        role="group"
        aria-label="选择装扮商品主题"
      >
        {commerceThemes.map(theme => (
          <button
            type="button"
            key={theme}
            disabled={disabled}
            aria-pressed={theme === themeId}
            onClick={() =>
              dispatch({ type: "commerce-select", themeId: theme })
            }
          >
            {theme}
          </button>
        ))}
      </div>
      <DigitalThemePanel
        key={themeId}
        state={state}
        dispatch={dispatch}
        notify={notify}
        themeId={themeId}
      />
      <OfflineThemePanel
        key={`offline-${themeId}`}
        state={state}
        dispatch={dispatch}
        notify={notify}
        themeId={themeId}
      />
      <details className="commerce-all-orders">
        <summary>查看本地数字订单 · {state.commerce.orders.length}</summary>
        {state.commerce.orders.length ? (
          state.commerce.orders.map(order => (
            <p key={order.id}>
              {order.id} · {order.label} · ¥{formatCents(order.priceCents)} ·
              仅演练，未实付
            </p>
          ))
        ) : (
          <p>尚无数字订单。credits与贡献记录不作为消费权益。</p>
        )}
      </details>
      <button
        type="button"
        className="commerce-secondary"
        onClick={() => setPhonePage("culture")}
      >
        <ArrowLeft size={14} aria-hidden="true" />
        回到装扮爱车，继续看全部13款
      </button>
    </div>
  );
}

export function ActivityServicePanel({
  state,
  dispatch,
  notify,
  activity,
}: CommerceProps & { activity: Activity }) {
  const [consent, setConsent] = useState(false);
  const disabled = commerceLocked(state);
  if (activity.id === "thanksgiving")
    return (
      <section className="commerce-activity">
        <h3>邻里感谢 · 免费</h3>
        <p>
          写一句谢谢、安静参加都免费；不要求赠credits或购买服务。参加仍需另行明确报名，场地开放待核实。
        </p>
      </section>
    );
  if (activity.id !== "christmas") return null;
  const intents = state.commerce.serviceIntents.filter(
    item => item.activityId === "christmas"
  );
  const active = intents.some(item => item.status === "requested");
  const submit = (action: CommerceAction, message: string) =>
    submitCommerceAction({ state, dispatch, notify }, action, message);
  return (
    <section className="commerce-activity" aria-label="车饰手作服务演练">
      <span className="commerce-kicker">组织服务，和活动报名分开</span>
      <h3>车饰手作 · 示例 ¥{formatCents(4900)}／人</h3>
      <p>
        含一份示例原创车饰手作材料（¥29）与组织指导（¥20），共¥49／1人；不含交通、餐饮，场地及场地费用未核实。饰品不遮挡视线或安全气囊，驻车摆放。
      </p>
      <p>
        这里只记录本地服务意向，不等于活动报名、实际支付、名额或场地确认。未履约、取消与退款责任须实际组织者另行确认；演练意向可取消，无费用。不扣credits，不影响免费互助或参加资格。
      </p>
      {disabled && (
        <p className="commerce-warning" role="status">
          请安全驻车并主动恢复后，再记录或取消服务意向。
        </p>
      )}
      <label className="commerce-consent">
        <input
          type="checkbox"
          disabled={disabled}
          checked={consent}
          onChange={event => setConsent(event.target.checked)}
        />
        <span>
          我已阅读包含项与边界，同意仅驻车记录1人的演练服务意向，不实际付款、不自动报名或确认场地。
        </span>
      </label>
      <button
        type="button"
        className="commerce-primary"
        disabled={disabled || !consent || active}
        onClick={() =>
          submit(
            {
              type: "commerce-service-request",
              activityId: activity.id,
              priceCents: 4900,
              consent,
            },
            "已记录本地手作服务意向；未报名、未支付、未确认场地。"
          )
        }
      >
        {active ? "已有待核对服务意向" : "记录服务意向 · 示例¥49／人"}
      </button>
      {intents.map(intent => (
        <article className="commerce-service-record" key={intent.id}>
          <p>
            {intent.id} · 1人 · ¥{formatCents(intent.priceCents)} ·{" "}
            {intent.status === "requested"
              ? "已记录待核对，未实付／未报名"
              : "已取消"}
          </p>
          {intent.status === "requested" && (
            <button
              type="button"
              className="commerce-secondary"
              disabled={disabled}
              onClick={() =>
                submit(
                  { type: "commerce-service-cancel", id: intent.id },
                  "已取消本地手作服务意向；活动报名保持原样。"
                )
              }
            >
              取消这条服务意向
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
