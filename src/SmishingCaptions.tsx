import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { ramp } from "./promo-motion";
import type { SmishingCaption } from "./smishing-captions";
import { S } from "./smishing-timing";
import { PAPER, YELLOW } from "./SmishPhone";

/** 출처 줄 바로 위에 놓이는 한 줄 자막 */
export const SmishingCaptions: React.FC<{ lines: SmishingCaption[] }> = ({
  lines,
}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const c = lines.find((l) => t >= l.startMs / 1000 && t < l.endMs / 1000);
  if (!c) {
    return null;
  }
  const show = ramp(t, c.startMs / 1000, 0.22);
  const hide = ramp(t, c.endMs / 1000 - 0.12, 0.12, Easing.linear);
  // 남색 통계 장면에서는 상자가 배경에 묻히지 않게 밝힌다
  const onNavy = t >= S.news && t < S.words;
  const [before, after] = c.text.split(c.accent);
  return (
    <div
      style={{
        position: "absolute",
        left: 130,
        right: 130,
        bottom: 116,
        display: "flex",
        justifyContent: c.align === "center" ? "center" : "flex-start",
        opacity: show * (1 - hide),
        translate: `0 ${(1 - show) * 16}px`,
      }}
    >
      <div
        style={{
          padding: "10px 30px 14px",
          borderRadius: 18,
          backgroundColor: onNavy ? "#2B4578" : "rgba(14,26,43,.92)",
          color: PAPER,
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1.3,
          letterSpacing: "-0.025em",
          whiteSpace: "nowrap",
        }}
      >
        {before}
        <span style={{ color: YELLOW }}>{c.accent}</span>
        {after}
      </div>
    </div>
  );
};
