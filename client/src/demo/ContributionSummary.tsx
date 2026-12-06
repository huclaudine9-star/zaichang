import { getContributionSummary } from "./community";
import type { DemoState } from "./model";
import "./community.css";

export type ContributionSummaryProps = {
  state: DemoState;
  actor: string;
  audience?: "self" | "nearby" | "members";
  compact?: boolean;
};

/** No ranking, safety seal or credits balance. Permission failure renders nothing. */
export default function ContributionSummary({
  state,
  actor,
  audience = "nearby",
  compact = false,
}: ContributionSummaryProps) {
  const summary = getContributionSummary(state, actor, audience);
  if (!summary) return null;
  const empty =
    !summary.handoffs &&
    !summary.returns &&
    !summary.resolved &&
    !summary.thanks;
  return (
    <section
      className={`community-summary ${compact ? "community-summary-compact" : ""}`}
      aria-label="自愿展示的普通互助摘要"
    >
      <header>
        <span className="community-kicker">普通工具互助 · 本地演练</span>
        <h3>
          {audience === "self" && actor === "self"
            ? "我的贡献记录"
            : "自愿分享的相处线索"}
        </h3>
      </header>
      {empty ? (
        <p className="community-muted">
          暂无可展示的已确认贡献。新用户也可以参加，不需要先帮助别人。
        </p>
      ) : (
        <dl className="community-counts">
          <div>
            <dt>提供工具交接</dt>
            <dd>{summary.handoffs} 次</dd>
          </div>
          <div>
            <dt>归还借用工具</dt>
            <dd>{summary.returns} 次</dd>
          </div>
          <div>
            <dt>请求者确认问题解决</dt>
            <dd>{summary.resolved} 次</dd>
          </div>
          <div>
            <dt>有效事后感谢</dt>
            <dd>{summary.thanks} 条</dd>
          </div>
        </dl>
      )}
      {!compact &&
        summary.publicThanks.map(text => (
          <blockquote key={text}>{text}</blockquote>
        ))}
      {(summary.pending > 0 || summary.disputed > 0) && (
        <p className="community-review-note" role="status">
          待核对 {summary.pending} 条 · 有争议 {summary.disputed}{" "}
          条；这些记录不计入已确认贡献。
        </p>
      )}
      <p className="community-muted community-boundary">
        收到工具不等于问题解决；记录不是安全保证、专业资质或平台认证。与消费和
        credits 余额无关。
      </p>
    </section>
  );
}
