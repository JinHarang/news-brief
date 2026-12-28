import { useEffect, useRef, useState, type ReactNode } from "react";

export const clamp = (v: number, a: number, b: number) =>
  Math.min(b, Math.max(a, v));

/** 이 브라우저에만 남는 기록. 저장이 막혀 있어도 놀이는 계속된다 */
export const load = <V,>(key: string, fallback: V): V => {
  try {
    const raw = localStorage.getItem(`video-play:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as V);
  } catch {
    return fallback;
  }
};
export const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(`video-play:${key}`, JSON.stringify(value));
  } catch {
    // 저장할 수 없는 브라우저
  }
};

/** 화면 주사율에 맞춰 부른다 */
export const useTick = (run: (now: number, dt: number) => void, on = true) => {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (!on) {
      return;
    }
    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      latest.current(now, Math.min(0.05, (now - last) / 1000));
      last = now;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [on]);
};

/** 놀이 화면과 설명을 나란히 놓는 틀 */
export const Layout: React.FC<{ stage: ReactNode; children: ReactNode }> = ({
  stage,
  children,
}) => (
  <div className="layout">
    <div className="stage">{stage}</div>
    <div className="side">{children}</div>
  </div>
);

/** 1920×1080 그림을 화면 칸에 가득 차게 맞춘다 */
export const Cover: React.FC<{ children: ReactNode }> = ({ children }) => {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 960, h: 540 });
  useEffect(() => {
    const el = box.current;
    if (!el) {
      return;
    }
    const watch = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const s = Math.max(size.w / 1920, size.h / 1080);
  return (
    <div ref={box} className="cover">
      <div
        style={{
          position: "absolute",
          width: 1920,
          height: 1080,
          left: (size.w - 1920 * s) / 2,
          top: (size.h - 1080 * s) / 2,
          scale: `${s}`,
          transformOrigin: "0 0",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** 성공했을 때만 나오는 햇살 도장 */
export const Verdict: React.FC<{ word: string; sub?: string }> = ({
  word,
  sub,
}) => (
  <div className="verdict" role="status">
    <i />
    <b>{word}</b>
    {sub ? <span>{sub}</span> : null}
  </div>
);
