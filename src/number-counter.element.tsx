// Remotion Elements의 "Number Counter"를 이 영상에 맞게 고친 버전.
// https://www.remotion.dev/elements/data/number-counter/
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const NumberCounter: React.FC<{
  value: number;
  /** 시작 시점과 길이(초) */
  delay: number;
  seconds?: number;
}> = ({ value, delay, seconds = 1.4 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const digits = Number.isInteger(value) ? 0 : 1;
  const current = interpolate(
    frame,
    [delay * fps, (delay + seconds) * fps],
    [0, value],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.exp),
    },
  );
  // Easing.exp은 끝에서도 99.9%까지만 가므로 큰 숫자는 직접 맞춘다
  const done = frame >= (delay + seconds) * fps;
  const format = (n: number) =>
    n.toLocaleString("ko-KR", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  // 최종 값의 폭을 미리 확보해 자릿수가 늘 때 단위가 밀리지 않게 한다
  return (
    <span
      style={{ display: "inline-grid", fontVariantNumeric: "tabular-nums" }}
    >
      <span style={{ gridArea: "1 / 1", visibility: "hidden" }}>
        {format(value)}
      </span>
      <span style={{ gridArea: "1 / 1", textAlign: "right" }}>
        {format(done ? value : current)}
      </span>
    </span>
  );
};
