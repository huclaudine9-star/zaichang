import type { DemoState } from "./model";
import { canSee, getOwnCard, hasCardMembership, sampleCards } from "./cards";
import { receiverFor, type NearRequest } from "./nearby";
import {
  ordinaryToolCategories,
  resourceCatalog,
  resourceProviderIds,
  type ResourceEntry,
} from "./resource-catalog";

export type GratitudeRecord = {
  requestId: string;
  sender: string;
  receiver: string;
  /** Private to the two demonstration actors. Never insert this into a public card. */
  text: string;
  /** A tool-specific, anonymous summary, not an automatic copy of the private text. */
  publicText: string;
  giftCredit: boolean;
  counted: boolean;
};
export type CommunityReview = {
  requestId: string;
  actor: string;
  status: "pending" | "disputed";
  issue: "handoff" | "return" | "outcome" | "thanks";
};
export type CommunityState = {
  thanks: GratitudeRecord[];
  published: Record<string, boolean>;
  reviews: CommunityReview[];
};
export type CommunityAction =
  | {
      type: "community-thank";
      requestId: string;
      actor: string;
      text: string;
      giftCredit?: boolean;
    }
  | {
      type: "community-publish";
      actor: string;
      visible: boolean;
      consent?: boolean;
    }
  | {
      type: "community-review";
      requestId: string;
      actor: string;
      status: CommunityReview["status"];
      issue: CommunityReview["issue"];
    };

/** No pre-generated helping history, gratitude or permission. All data is in memory. */
export function initialCommunityState(): CommunityState {
  return { thanks: [], published: {}, reviews: [] };
}
export const communityLocked = (state: DemoState) =>
  state.vehicle !== "parked" || state.resumeNeeded;
const knownActor = (actor: string) =>
  actor === "self" || resourceProviderIds.some(id => id === actor);

/** Exact ordinary-tool catalog identity; a plausible topic or prefix is not evidence. */
export function getOrdinaryRequestResource(
  state: DemoState,
  request: NearRequest
): ResourceEntry | undefined {
  const entry = resourceCatalog.find(item => item.id === request.resourceId);
  const index = state.nearRequests.indexOf(request);
  if (
    !entry ||
    !ordinaryToolCategories.includes(entry.category) ||
    request.kind !== "resource" ||
    request.target !== entry.target ||
    request.sender !== "self" ||
    !knownActor(receiverFor(state, request)) ||
    request.id !== `near-${index + 1}` ||
    state.nearRequests.filter(item => item.id === request.id).length !== 1 ||
    request.resourceStock !== entry.quantity ||
    request.returnable !== entry.returnable ||
    !Number.isSafeInteger(request.resourceUnits) ||
    (request.resourceUnits ?? 0) < 1 ||
    (request.resourceUnits ?? 0) > entry.quantity ||
    !request.assistance ||
    !entry.assistanceOptions.includes(request.assistance) ||
    (entry.returnable && !request.returnPlan?.trim())
  )
    return undefined;
  return entry;
}
export function isConfirmedOrdinaryRequest(
  state: DemoState,
  request: NearRequest
): boolean {
  return Boolean(
    getOrdinaryRequestResource(state, request) &&
      request.status === "resolved" &&
      (!request.returnable ||
        ["out", "return-declared", "returned"].includes(
          request.loanState ?? ""
        ))
  );
}
const underReview = (state: DemoState, requestId: string) =>
  state.community.reviews.some(review => review.requestId === requestId);
const involved = (state: DemoState, request: NearRequest, actor: string) =>
  actor === request.sender || actor === receiverFor(state, request);
const hasActorContext = (state: DemoState, actor: string) =>
  knownActor(actor) &&
  (actor === "self" ||
    state.nearRequests.some(
      request =>
        isConfirmedOrdinaryRequest(state, request) &&
        receiverFor(state, request) === actor
    ));

/** Separate ledger: only an explicit optional thank-you moves one noncash credit. */
export function reduceCommunityAction(
  state: DemoState,
  action: CommunityAction
): DemoState {
  if (
    communityLocked(state) ||
    action.actor !== state.inboxAs ||
    !knownActor(action.actor)
  )
    return state;
  if (action.type === "community-publish") {
    if (
      !hasActorContext(state, action.actor) ||
      (action.visible && action.consent !== true) ||
      typeof action.visible !== "boolean" ||
      Boolean(state.community.published[action.actor]) === action.visible
    )
      return state;
    return {
      ...state,
      community: {
        ...state.community,
        published: {
          ...state.community.published,
          [action.actor]: action.visible,
        },
      },
    };
  }
  const request = state.nearRequests.find(item => item.id === action.requestId);
  if (
    !request ||
    !isConfirmedOrdinaryRequest(state, request) ||
    !involved(state, request, action.actor)
  )
    return state;
  if (action.type === "community-review") {
    if (
      !["pending", "disputed"].includes(action.status) ||
      !["handoff", "return", "outcome", "thanks"].includes(action.issue) ||
      state.community.reviews.some(
        review =>
          review.requestId === request.id &&
          review.actor === action.actor &&
          review.status === action.status &&
          review.issue === action.issue
      )
    )
      return state;
    // Do not erase history or quietly clear a dispute with a unilateral button.
    return {
      ...state,
      community: {
        ...state.community,
        reviews: [
          ...state.community.reviews,
          {
            requestId: request.id,
            actor: action.actor,
            status: action.status,
            issue: action.issue,
          },
        ],
      },
    };
  }
  if (action.type !== "community-thank") return state;
  const text = action.text.trim().slice(0, 120);
  const receiver = receiverFor(state, request);
  const pair = state.community.thanks.filter(
    record => record.sender === request.sender && record.receiver === receiver
  );
  if (
    action.actor !== "self" ||
    action.actor !== request.sender ||
    !text ||
    underReview(state, request.id) ||
    state.community.thanks.some(record => record.requestId === request.id) ||
    (action.giftCredit !== undefined &&
      typeof action.giftCredit !== "boolean") ||
    (action.giftCredit === true &&
      (state.credits < 1 || pair.some(record => record.giftCredit)))
  )
    return state;
  const giftCredit = action.giftCredit === true;
  const resource = getOrdinaryRequestResource(state, request)!;
  return {
    ...state,
    ...(giftCredit
      ? {
          credits: state.credits - 1,
          receivedCredits: {
            ...state.receivedCredits,
            [receiver]: (state.receivedCredits[receiver] ?? 0) + 1,
          },
        }
      : {}),
    community: {
      ...state.community,
      thanks: [
        ...state.community.thanks,
        {
          requestId: request.id,
          sender: request.sender,
          receiver,
          text,
          publicText: `谢谢你借出${resource.title}，并一起核对交接。`,
          giftCredit,
          counted: pair.length === 0,
        },
      ],
    },
  };
}

export type ContributionSummaryData = {
  handoffs: number;
  returns: number;
  resolved: number;
  thanks: number;
  pending: number;
  disputed: number;
  publicThanks: string[];
};
function deriveSummary(
  state: DemoState,
  actor: string
): ContributionSummaryData {
  const summary: ContributionSummaryData = {
    handoffs: 0,
    returns: 0,
    resolved: 0,
    thanks: 0,
    pending: 0,
    disputed: 0,
    publicThanks: [],
  };
  for (const request of state.nearRequests) {
    if (
      !isConfirmedOrdinaryRequest(state, request) ||
      !involved(state, request, actor)
    )
      continue;
    const reviews = state.community.reviews.filter(
      review => review.requestId === request.id
    );
    if (reviews.length) {
      if (reviews.some(review => review.status === "disputed"))
        summary.disputed++;
      else summary.pending++;
      continue;
    }
    const provider = receiverFor(state, request) === actor;
    if (provider) {
      summary.handoffs++;
      if (request.problemResult === "resolved") summary.resolved++;
    }
    if (actor === request.sender && request.loanState === "returned")
      summary.returns++;
    const thanks = state.community.thanks.find(
      record =>
        record.requestId === request.id &&
        record.sender === request.sender &&
        record.receiver === actor
    );
    if (thanks) {
      if (thanks.counted) summary.thanks++;
      // Public text is rebuilt from catalog data rather than trusting stored user text.
      summary.publicThanks.push(
        `谢谢你借出${getOrdinaryRequestResource(state, request)!.title}，并一起核对交接。`
      );
    }
  }
  summary.publicThanks = [...new Set(summary.publicThanks)].slice(-2);
  return summary;
}

/** Actor lens is not a shortcut for reading another person's private contribution. */
export function getOwnContributionSummary(
  state: DemoState,
  actor = "self"
): ContributionSummaryData | null {
  return actor === state.inboxAs && hasActorContext(state, actor)
    ? deriveSummary(state, actor)
    : null;
}
/** Separate consent AND independent car/profile permissions, even when mounted alone. */
export function getPublicContributionSummary(
  state: DemoState,
  actor: string,
  audience: "nearby" | "members" = "nearby"
): ContributionSummaryData | null {
  if (!hasActorContext(state, actor) || !state.community.published[actor])
    return null;
  const card =
    actor === "self"
      ? getOwnCard(state)
      : sampleCards.find(c => c.id === actor);
  if (!card) return null;
  const membership = hasCardMembership(state, card);
  if (
    !canSee(card.carVisibility, audience, membership) ||
    !canSee(card.profileVisibility, audience, membership)
  )
    return null;
  return deriveSummary(state, actor);
}
export function getContributionSummary(
  state: DemoState,
  actor: string,
  audience: "self" | "nearby" | "members" = "nearby"
): ContributionSummaryData | null {
  // Only self's card may use the self audience. Samples always use a public lens.
  return audience === "self" && actor === "self"
    ? getOwnContributionSummary(state, actor)
    : getPublicContributionSummary(
        state,
        actor,
        audience === "members" ? "members" : "nearby"
      );
}
