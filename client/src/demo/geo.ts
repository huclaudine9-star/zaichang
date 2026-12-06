export const nearbyScopes = ["漕河泾公园", "上海市"] as const;
export type NearbyScope = (typeof nearbyScopes)[number];

/** Fictional records in Shanghai; city scope includes the park, not another disjoint place. */
export function scopeContains(location: string, scope: string): boolean {
  if (scope === "上海市")
    return location.startsWith("上海市") || location.startsWith("漕河泾公园");
  return (
    location === scope ||
    location.startsWith(`${scope} ·`) ||
    location.startsWith(`${scope}周边`)
  );
}

export function scopeCaption(scope: string): string {
  return scope === "上海市" ? "全上海 · 包含公园附近" : "此时此地 · 公园附近";
}
