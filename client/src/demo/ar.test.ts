import { describe, expect, it } from "vitest";
import { initialState } from "./model";
import { layoutMarker } from "./ARScene";
import {
  arTracks,
  getARMarkers,
  sampleARTrack,
  videoRect,
  type ARTrack,
} from "./ar";

const track: ARTrack = {
  id: "test",
  cardId: "camp-host",
  title: "test",
  start: 2,
  end: 3,
  method: "test",
  frames: [
    { t: 2, x: 0.4, y: 0.5, w: 0.1, h: 0.1, valid: true },
    { t: 2.2, x: 0.5, y: 0.6, w: 0.1, h: 0.1, valid: true },
  ],
};
describe("视频域 AR 不冒充身份和空间定位", () => {
  it("三段轨迹均有人工初始化来源说明，不包含物理距离或身份字段", () => {
    expect(arTracks).toHaveLength(3);
    for (const t of arTracks) {
      expect(t.method).toContain("manually initialized");
      expect(t.frames.length).toBeGreaterThan(1);
      expect(JSON.stringify(t)).not.toContain("plate");
      expect(JSON.stringify(t)).not.toContain("distanceMeters");
    }
  });
  it("只在两个连续有效帧之间插值，不外推到时段外或未来画面", () => {
    expect(sampleARTrack(track, 2.1)?.x).toBeCloseTo(0.45);
    expect(sampleARTrack(track, 1.9)).toBeNull();
    expect(sampleARTrack(track, 2.4)).toBeNull();
    expect(sampleARTrack(track, Number.NaN)).toBeNull();
  });
  it("无效跟踪帧、样本断裂或对象越界都撤下锚点", () => {
    expect(
      sampleARTrack(
        {
          ...track,
          frames: [track.frames[0], { ...track.frames[1], valid: false }],
        },
        2.1
      )
    ).toBeNull();
    expect(
      sampleARTrack(
        { ...track, frames: [track.frames[0], { ...track.frames[1], t: 2.8 }] },
        2.4
      )
    ).toBeNull();
    expect(
      sampleARTrack(
        { ...track, frames: track.frames.map(f => ({ ...f, x: 0.95 })) },
        2
      )
    ).toBeNull();
  });
  it("关闭演练绑定或专注档不生成身份标注", () => {
    expect(getARMarkers(initialState(), 2, 2, false)).toEqual([]);
    expect(getARMarkers(initialState(), 1, 2)).toEqual([]);
  });
  it("未知、接管、驻车待恢复撤下身份，驾驶旧恢复标志不误撤基础附近层", () => {
    for (const s of [
      { ...initialState(), vehicle: "unknown" as const },
      { ...initialState(), vehicle: "takeover" as const },
      { ...initialState(), resumeNeeded: true },
    ])
      expect(getARMarkers(s, 2, 2)).toEqual([]);
    expect(
      getARMarkers(
        { ...initialState(), vehicle: "driving", resumeNeeded: true },
        2,
        2
      )
    ).toHaveLength(1);
  });
  it("不把私有人卡字段混入标注，驾驶不显示驻车车卡话题", () => {
    const s = {
      ...initialState(),
      bio: "PRIVATE",
      hobbies: ["PRIVATE"],
      carNote: "PRIVATE",
    };
    const markers = getARMarkers(s, 2, 2);
    expect(markers).toHaveLength(1);
    expect(JSON.stringify(markers)).not.toContain("PRIVATE");
    expect(
      getARMarkers({ ...s, vehicle: "driving" }, 3, 2)[0].topic
    ).toBeUndefined();
    expect(getARMarkers(s, 3, 2)[0].topic).toBeTruthy();
  });
  it("实际跟踪丢失后及未标注片段不保留可联系对象", () => {
    expect(getARMarkers(initialState(), 2, 28)).toEqual([]);
    expect(getARMarkers(initialState(), 2, 60)).toEqual([]);
    expect(getARMarkers(initialState(), 2, 89)).toEqual([]);
  });
  it("视频与锚点共用contain画幅，窄高容器保留上下留黑", () => {
    expect(videoRect(960, 424)).toEqual({
      x: 0,
      y: 0,
      width: 960,
      height: 424,
    });
    const r = videoRect(300, 210);
    expect(r.width).toBe(300);
    expect(r.height).toBeCloseTo(132.5);
    expect(r.y).toBeCloseTo(38.75);
  });
  it("车旁标签与车体水平分离，不盖车顶或尾部信号", () => {
    const marker = getARMarkers(initialState(), 2, 2)[0];
    const layout = layoutMarker(marker, { width: 960, height: 424 });
    expect(layout).not.toBeNull();
    expect(layout!.label.x + layout!.label.width).toBeLessThan(layout!.box.x);
  });
  it("极窄视野无法安全排布标签时不保留目标", () => {
    const marker = getARMarkers(initialState(), 2, 2)[0];
    expect(layoutMarker(marker, { width: 100, height: 210 })).toBeNull();
  });
});
