import { useEffect, useId, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  LockKeyhole,
  QrCode,
  RotateCcw,
  ScanLine,
  Truck,
} from "lucide-react";
import CarActions from "./CarActions";
import { sampleCards } from "./cards";
import { locked, type DemoProps, type DemoState } from "./model";
import { getSpot, requestAllowed } from "./nearby";
import "./move-scanner.css";

export type MoveScannerProps = Pick<
  DemoProps,
  "state" | "dispatch" | "notify" | "setPhonePage"
>;

/** Local demo payloads only: never follow a URL or infer a vehicle from text. */
export function parseMoveCode(state: DemoState, code: string): string | null {
  if (locked(state, "phone")) return null;
  const match = /^zaichang:move:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(code.trim());
  if (!match) return null;
  const id = match[1];
  // The registered public sample list is the whitelist, including future samples.
  if (!sampleCards.some(card => card.id === id)) return null;
  const spot = getSpot(state, id);
  return spot?.card.carVisibility === "授权公开" &&
    requestAllowed(state, id, "move")
    ? id
    : null;
}

export default function MoveScanner({
  state,
  dispatch,
  notify,
  setPhonePage,
}: MoveScannerProps) {
  const fieldId = useId();
  const [exampleId, setExampleId] = useState("camp-host");
  const [code, setCode] = useState("");
  const [recognizedId, setRecognizedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const disabled = locked(state, "phone");
  const examples = sampleCards.flatMap(card => {
    const spot = getSpot(state, card.id);
    return spot?.card.carVisibility === "授权公开" &&
      requestAllowed(state, card.id, "move")
      ? [spot]
      : [];
  });
  const selectedExample =
    examples.find(spot => spot.card.id === exampleId) ?? examples[0];
  const payload = selectedExample
    ? `zaichang:move:${selectedExample.card.id}`
    : "";
  // Re-check public scope and independent tool permission on every render.
  const validId = recognizedId
    ? parseMoveCode(state, `zaichang:move:${recognizedId}`)
    : null;
  const recognized = validId ? getSpot(state, validId) : undefined;

  useEffect(() => {
    if (disabled) {
      setRecognizedId(null);
      setCode("");
      setError("");
    }
  }, [disabled]);

  const reset = () => {
    setRecognizedId(null);
    setCode("");
    setError("");
  };
  const identify = (value: string) => {
    if (locked(state, "phone")) return;
    const id = parseMoveCode(state, value);
    setRecognizedId(id);
    setError(
      id
        ? ""
        : "未识别为可联系的公开演示车卡。仅支持已登记且开放挪车许可的 zaichang:move:公开ID；不访问网址，也不把任意文字当作车辆。"
    );
  };

  return (
    <section className="ms" aria-label="扫码联系挪车">
      <header className="ms-header">
        <button
          type="button"
          className="ms-icon-button"
          aria-label="返回寻求帮助"
          onClick={() => setPhonePage("nearby")}
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div>
          <h2>扫码联系挪车</h2>
          <p>先核对对应车卡，再提交具体事项。</p>
        </div>
        <span className="ms-badge">扫码演示</span>
      </header>

      <div className="ms-demo-note">
        <Info size={17} aria-hidden="true" />
        <p>
          本页是本地扫描演示，不会打开摄像头或自动识别，不会发送真实短信或通知。
        </p>
      </div>

      {disabled && (
        <div className="ms-warning" role="status">
          <LockKeyhole size={18} aria-hidden="true" />
          <p>
            当前绑定驾驶状态受限。请安全驻车并主动恢复后，再识别或提交挪车事项。
          </p>
        </div>
      )}

      {!recognized && (
        <>
          <figure className="ms-viewfinder">
            <div className="ms-frame" aria-hidden="true">
              <i className="ms-corner ms-corner-tl" />
              <i className="ms-corner ms-corner-tr" />
              <i className="ms-corner ms-corner-bl" />
              <i className="ms-corner ms-corner-br" />
              <QrCode size={82} strokeWidth={1.5} />
              <span>图形示意 · 非可扫描二维码</span>
            </div>
            <figcaption>
              <b>二维码识别取景框 · 示意</b>
              <span>
                这里不是摄像头画面。点击下方按钮，模拟读取选中的固定示例码。
              </span>
            </figcaption>
          </figure>

          <div className="ms-sample-card">
            <label htmlFor={`${fieldId}-example`}>选择公开挪车示例</label>
            <select
              id={`${fieldId}-example`}
              value={selectedExample?.card.id ?? ""}
              disabled={disabled || !examples.length}
              onChange={event => {
                setExampleId(event.target.value);
                reset();
              }}
            >
              {!examples.length && <option value="">暂无开放的公开示例</option>}
              {examples.map(spot => (
                <option key={spot.card.id} value={spot.card.id}>
                  {spot.card.carAlias} · {spot.card.id}
                </option>
              ))}
            </select>
            {payload && <code className="ms-payload">{payload}</code>}
            <button
              type="button"
              className="ms-button ms-primary ms-wide"
              disabled={disabled || !payload}
              onClick={() => {
                if (locked(state, "phone") || !payload) return;
                setCode(payload);
                identify(payload);
              }}
            >
              <ScanLine size={18} aria-hidden="true" />
              扫描示例码（模拟）
            </button>
            <p>仅在点击时本地读取上方固定 payload，不识别现实车辆。</p>
          </div>

          <form
            className="ms-code-form"
            onSubmit={event => {
              event.preventDefault();
              identify(code);
            }}
          >
            <label htmlFor={`${fieldId}-code`}>也可以输入演示码</label>
            <input
              id={`${fieldId}-code`}
              type="text"
              value={code}
              maxLength={160}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="zaichang:move:family-host"
              disabled={disabled}
              aria-describedby={`${fieldId}-hint${error ? ` ${fieldId}-error` : ""}`}
              aria-invalid={Boolean(error)}
              onChange={event => {
                setCode(event.target.value);
                setError("");
                setRecognizedId(null);
              }}
            />
            <p id={`${fieldId}-hint`}>
              只接受已登记公开示例的 zaichang:move:ID 格式；URL 不会被访问。
            </p>
            <button
              type="submit"
              className="ms-button ms-secondary ms-wide"
              disabled={disabled || !code.trim()}
            >
              识别输入码（演示） <ArrowRight size={15} aria-hidden="true" />
            </button>
          </form>
        </>
      )}

      {error && (
        <p className="ms-error" id={`${fieldId}-error`} role="alert">
          {error}
        </p>
      )}
      {recognizedId && !recognized && !disabled && !error && (
        <p className="ms-error" role="status">
          该示例车卡已不公开，或挪车工具许可未开放。请重新扫描其他公开示例。
        </p>
      )}

      {recognized && validId && (
        <article className="ms-result" aria-label="已识别的公开演示车卡">
          <div className="ms-result-heading" role="status">
            <span className="ms-result-icon">
              <Truck size={22} aria-hidden="true" />
            </span>
            <div>
              <small>已识别演示码 · 请核对接收对象</small>
              <h3>{recognized.card.carAlias}</h3>
            </div>
          </div>
          <dl className="ms-details">
            <div>
              <dt>公开车卡</dt>
              <dd>{recognized.card.carAlias}</dd>
            </div>
            <div>
              <dt>挪车接收人</dt>
              <dd>此车卡的授权工具接收人（示例账户）</dd>
            </div>
            <div>
              <dt>响应许可</dt>
              <dd>
                <Check size={13} aria-hidden="true" /> 已开放挪车工具事项
              </dd>
            </div>
          </dl>
          <p className="ms-recipient-note">
            必要资源联系人与挪车工具接收人不一定是同一人；也不推定其为车主或当前驾驶者。
            此处仅展示公开车卡别名，不展示电话、车牌或私有昵称。
          </p>
          <CarActions
            key={validId}
            state={state}
            dispatch={dispatch}
            notify={notify}
            cardId={validId}
            compact
            initialKind="move"
          />
        </article>
      )}

      <div className="ms-flow-note">
        <Check size={16} aria-hidden="true" />
        <p>
          <b>确认收到，不等于车辆已移动</b>
          <span>
            本地提交 → 接收人在中控演练明确回应 → 声明正在处理 →
            请求者实际核实通路恢复。
          </span>
        </p>
      </div>
      <div className="ms-footer-actions">
        <button
          type="button"
          className="ms-button ms-secondary"
          onClick={reset}
        >
          <RotateCcw size={15} aria-hidden="true" /> 重新扫码
        </button>
        <button
          type="button"
          className="ms-button ms-secondary"
          onClick={() => setPhonePage("nearby")}
        >
          返回寻求帮助 <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <p className="ms-footnote">
        重新扫码不撤销已提交的事项；后续回应仍沿用原有求助记录。本页不提供实车操作。
      </p>
    </section>
  );
}
