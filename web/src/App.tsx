import { Suspense, lazy, useEffect, useState } from "react";
import { FORMS, unpack, type Forms, type Id } from "./forms";

// 고른 놀이만 내려받는다
const ChipMemory = lazy(() =>
  import("./games/ChipMemory").then((m) => ({ default: m.ChipMemory })),
);
const GuessBar = lazy(() =>
  import("./games/GuessBar").then((m) => ({ default: m.GuessBar })),
);
const BeatTap = lazy(() =>
  import("./games/BeatTap").then((m) => ({ default: m.BeatTap })),
);
const StudyTimer = lazy(() =>
  import("./games/StudyTimer").then((m) => ({ default: m.StudyTimer })),
);
const JarStudio = lazy(() =>
  import("./games/JarStudio").then((m) => ({ default: m.JarStudio })),
);
const WalkGame = lazy(() =>
  import("./games/WalkGame").then((m) => ({ default: m.WalkGame })),
);
const Maker = lazy(() => import("./Maker").then((m) => ({ default: m.Maker })));

const TABS: { id: Id; name: string }[] = [
  { id: "news", name: "뉴스 브리핑 · 속보" },
  { id: "chart", name: "데이터 · 통계 차트" },
  { id: "reel", name: "릴스 · 쇼츠 자막" },
  { id: "cardnews", name: "카드뉴스 → 모션" },
  { id: "promo", name: "제품 · 홍보 광고" },
  { id: "map", name: "지도 · 동선 스토리" },
];

const read = () => {
  const [route, query = ""] = window.location.hash.slice(1).split("?d=");
  const [name, mode] = route.split("/");
  const id = TABS.find((t) => t.id === name)?.id ?? "news";
  return { id, make: mode === "make", data: query || null };
};

export const App: React.FC = () => {
  const [at, setAt] = useState(read);
  const [forms, setForms] = useState<Forms>(() => ({
    ...FORMS,
    [at.id]: unpack(at.id, at.data),
  }));

  useEffect(() => {
    const move = () => {
      const next = read();
      setAt(next);
      if (next.data) {
        setForms((f) => ({ ...f, [next.id]: unpack(next.id, next.data) }));
      }
    };
    window.addEventListener("hashchange", move);
    return () => window.removeEventListener("hashchange", move);
  }, []);

  const make = <K extends Id>(id: K, change: Partial<Forms[K]>) => {
    setForms((f) => ({ ...f, [id]: { ...f[id], ...change } }));
    window.location.hash = `${id}/make`;
  };

  return (
    <div className={`room ${at.id}`}>
      <header>
        <h1>영상 놀이방</h1>
        <a href="../../#videos">놀이터로 돌아가기</a>
      </header>
      <nav aria-label="영상 여섯 편">
        {TABS.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={t.id === at.id ? "page" : undefined}
          >
            {t.name}
          </a>
        ))}
      </nav>
      <main>
        <div className="mode" role="group" aria-label="보기">
          <a href={`#${at.id}`} aria-current={at.make ? undefined : "true"}>
            놀기
          </a>
          <a
            href={`#${at.id}/make`}
            aria-current={at.make ? "true" : undefined}
          >
            내 영상 만들기
          </a>
        </div>
        <Suspense fallback={<p className="wait">불러오는 중이에요.</p>}>
          {at.make ? (
            <Maker
              key={at.id}
              id={at.id}
              form={forms[at.id]}
              onChange={(form) => setForms((f) => ({ ...f, [at.id]: form }))}
            />
          ) : at.id === "news" ? (
            <ChipMemory />
          ) : at.id === "chart" ? (
            <GuessBar
              onMake={([v1, v2, v3, v4, v5]) =>
                make("chart", {
                  title: "내가 예상한 신규 구독자",
                  v1,
                  v2: v2 || 1,
                  v3: v3 || 1,
                  v4: v4 || 1,
                  v5: v5 || 1,
                })
              }
            />
          ) : at.id === "reel" ? (
            <BeatTap />
          ) : at.id === "cardnews" ? (
            <StudyTimer />
          ) : at.id === "promo" ? (
            <JarStudio
              onMake={(product, color) => make("promo", { product, color })}
            />
          ) : (
            <WalkGame />
          )}
        </Suspense>
      </main>
      <footer>
        <p>
          연습용으로 만들었어요. 뉴스와 차트의 숫자는 예시이고, 크림은 가상
          제품이에요.
        </p>
        <p>
          <a href="https://github.com/JinHarang/news-brief">코드 보기</a>
          <a href="https://www.openstreetmap.org/copyright">
            © OpenStreetMap contributors
          </a>
        </p>
      </footer>
    </div>
  );
};
