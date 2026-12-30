import { Composition } from "remotion";
import { CardNews } from "./CardNews";
import { cardNewsDuration } from "./card-news-timing";
import { DataChart } from "./DataChart";
import { MapStory } from "./MapStory";
import { GANGNAM_TO_HANGANG } from "./map-route";
import { NewsBrief } from "./NewsBrief";
import { ProductPromo } from "./ProductPromo";
import { ReelsCaption } from "./ReelsCaption";
import { SmishingFilm } from "./SmishingFilm";
import { S } from "./smishing-timing";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SmishingFilm"
        component={SmishingFilm}
        durationInFrames={S.total * 30}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          sound: true,
          captions: true,
          narration: true,
          voice: "sohee" as const,
        }}
      />
      <Composition
        id="NewsBrief"
        component={NewsBrief}
        durationInFrames={720}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: "뉴스 브리핑",
          dateLabel: "12월 1~20일 집계",
          headline: ["AI 반도체 수출", "역대 최대"],
          subheadline: "12월 1~20일 87억 달러 · 전년 대비 +21%",
          stats: [
            {
              label: "반도체 수출액",
              prefix: "",
              value: 87,
              unit: "억 달러",
              visual: "none" as const,
            },
            {
              label: "전년 대비",
              prefix: "+",
              value: 21,
              unit: "%",
              visual: "up" as const,
            },
            {
              label: "집계 기간",
              prefix: "",
              value: 20,
              unit: "일",
              visual: "days" as const,
            },
          ],
          growthPercent: 21,
          sources: ["산업통상자원부", "관세청"],
          sound: true,
          note: "",
        }}
      />
      <Composition
        id="DataChart"
        component={DataChart}
        durationInFrames={480}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: "월별 신규 구독자 수",
          period: "1~5월",
          unit: "명",
          bars: [
            { label: "1월", value: 32 },
            { label: "2월", value: 48 },
            { label: "3월", value: 41 },
            { label: "4월", value: 76 },
            { label: "5월", value: 92 },
          ],
          highlightIndex: 4,
          source: "자체 집계",
          sound: true,
        }}
      />
      <Composition
        id="ReelsCaption"
        component={ReelsCaption}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          hook: ["왜 이 영상,", "3초면 끝?"],
          hookHighlight: "3초",
          body: "오늘의 핵심은 자막입니다",
          cta: "저장 · 팔로우",
          sound: true,
        }}
      />
      <Composition
        id="CardNews"
        component={CardNews}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1080}
        // 카드 수를 바꾸면 길이가 자동으로 맞춰진다
        calculateMetadata={({ props }) => ({
          durationInFrames: cardNewsDuration(props.slides.length),
        })}
        defaultProps={{
          slides: [
            {
              title: "하루 20분\n공부법",
              bullets: [],
              visual: "clock" as const,
            },
            {
              title: "자리부터 정하기",
              bullets: ["매일 같은 자리에 앉기", "책상에는 책 한 권만"],
              visual: "desk" as const,
            },
            {
              title: "20분 타이머 켜기",
              bullets: [
                "휴대폰은 손이 닿지 않는 곳에",
                "타이머가 울리면 바로 멈추기",
              ],
              visual: "timer" as const,
            },
            {
              title: "한 줄로 남기기",
              bullets: ["책을 덮고 떠올려 보기", "오늘 배운 것 한 줄 쓰기"],
              visual: "note" as const,
            },
            {
              title: "달력에 표시하기",
              bullets: [
                "끝낸 날마다 동그라미 하나",
                "놓친 날은 다음 날 다시 시작",
              ],
              visual: "calendar" as const,
            },
            { title: "저장 · 공유", bullets: [], visual: "share" as const },
          ],
          sound: true,
        }}
      />
      <Composition
        id="ProductPromo"
        component={ProductPromo}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          product: "데일리\n수분 크림",
          points: ["24시간 보습", "민감성 테스트 완료", "식물 유래 성분"],
          listPrice: 29000,
          discount: 30,
          salePrice: 20300,
          cta: "지금 주문하기",
          sound: true,
        }}
      />
      <Composition
        id="MapStory"
        component={MapStory}
        durationInFrames={540}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          map: "map-ground.png",
          mapSize: { width: 3840, height: 2160 },
          start: { name: "강남역", x: 2886, y: 1747 },
          stop: { name: "고속터미널역", x: 1566, y: 1250 },
          end: { name: "한강공원", x: 959, y: 819 },
          route: GANGNAM_TO_HANGANG,
          totalKm: 4.2,
          walkMinutes: 52,
          credit: "지도 데이터 © OpenStreetMap contributors",
          sound: true,
        }}
      />
    </>
  );
};
