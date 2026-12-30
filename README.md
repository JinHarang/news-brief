# 영상 여섯 편과 스미싱 예방 영상

뉴스, 차트, 릴스, 카드뉴스, 광고, 지도 영상의 코드입니다. [Remotion](https://www.remotion.dev)(React)으로 만들었습니다. **연습용으로 만들었습니다.**

**모아 보기: https://jinharang.github.io/k-skills-test_/#videos** (소리가 나옵니다)

| 순서 | 영상 | 크기 | 길이 | 이름 |
| --- | --- | --- | --- | --- |
| 1 | [뉴스 브리핑 · 속보](https://jinharang.github.io/k-skills-test_/videos/news.mp4) | 1920×1080 | 24초 | `NewsBrief` |
| 2 | [데이터 · 통계 차트](https://jinharang.github.io/k-skills-test_/videos/chart.mp4) | 1920×1080 | 16초 | `DataChart` |
| 3 | [릴스 · 쇼츠 자막](https://jinharang.github.io/k-skills-test_/videos/reel.mp4) | 1080×1920 | 15초 | `ReelsCaption` |
| 4 | [카드뉴스 → 모션](https://jinharang.github.io/k-skills-test_/videos/cardnews.mp4) | 1080×1080 | 15초 | `CardNews` |
| 5 | [제품 · 홍보 광고](https://jinharang.github.io/k-skills-test_/videos/promo.mp4) | 1920×1080 | 15초 | `ProductPromo` |
| 6 | [지도 · 동선 스토리](https://jinharang.github.io/k-skills-test_/videos/map.mp4) | 1920×1080 | 18초 | `MapStory` |
| 7 | [스미싱 예방](https://jinharang.github.io/k-skills-test_/videos/smishing.mp4) | 1920×1080 | 60초 | `SmishingFilm` |

<p>
  <img src="docs/news.webp" height="150" alt="뉴스 브리핑 장면: AI 반도체 수출 제목과 반도체 칩 그림">
  <img src="docs/chart.webp" height="150" alt="월별 신규 구독자 수 막대 차트">
  <img src="docs/reel.webp" height="150" alt="“왜 이 영상, 3초면 끝?” 문구가 있는 세로 화면">
  <img src="docs/cardnews.webp" height="150" alt="“하루 20분 공부법” 표지와 시계 그림">
  <img src="docs/promo.webp" height="150" alt="식물 잎이 둘러싼 수분 크림 용기">
  <img src="docs/map.webp" height="150" alt="강남역에서 한강공원으로 걸어가는 경로 지도">
</p>

## 스미싱 예방 영상

여섯 영상의 3D 크림, 뉴스 화면 전환, 지도 등을 다시 써서 만든 60초 영상입니다. 할인 문자 한 통이 어떻게 함정이 되는지, 이미 앱을 설치했다면 무엇을 해야 하는지 알려 줍니다.

```bash
npx remotion render SmishingFilm out/smishing.mp4
```

내레이션은 `voice` 속성으로 고릅니다. 목소리마다 대본과 자막이 다릅니다.

- `sohee` (기본): Qwen3-TTS CustomVoice의 Sohee. 자막은 `src/smishing-captions-sohee.ts`에 있고, 음성에서 잰 시각을 씁니다.
- `sunhi`: Microsoft Edge의 한국어 음성. 자막은 `src/smishing-captions.ts`에 있고, 바꾼 뒤에는 `pip install edge-tts`를 하고 `node scripts/make-smishing-voice.mjs`로 다시 만듭니다.

목소리 비교 샘플과 음성 생성 스크립트는 [`voice`](voice/README.md) 폴더에 있습니다.

통계와 대처법은 과학기술정보통신부, KISA, 금융위원회, 금융감독원, 개인정보보호위원회 자료를 2026년 12월 28일에 확인해 새로 썼습니다. 숫자와 원문 주소는 `src/smishing-facts.ts`에 있습니다. 문자, 제품, 인물은 예시이며, 이 영상은 기관이 만든 공식 영상이 아닙니다.

## 영상 놀이방

**놀러 가기: https://jinharang.github.io/k-skills-test_/videos/play/**

영상마다 놀이가 하나씩 있고, 문구와 숫자를 바꿔 내 영상으로 볼 수 있습니다. 바꾼 내용은 링크로 공유할 수 있습니다.

| 영상 | 놀이 |
| --- | --- |
| 뉴스 브리핑 · 속보 | 칩 불빛 외우기: 메모리에 불이 켜진 순서를 기억합니다 |
| 데이터 · 통계 차트 | 다음 달 맞히기: 막대를 끌어 다음 값을 예상합니다 |
| 릴스 · 쇼츠 자막 | 박자 맞추기: 내 문장의 단어를 박자에 맞춰 누릅니다 |
| 카드뉴스 → 모션 | 진짜 20분: 공부 타이머와 30일 도장판입니다 |
| 제품 · 홍보 광고 | 크림 열어 보기: 3D 용기를 돌리고 이름과 색을 바꿉니다 |
| 지도 · 동선 스토리 | 왼발 오른발: 강남역에서 한강공원까지 걷습니다 |

```bash
npm run play
```

http://localhost:5180 에서 열립니다. 웹에 올릴 파일은 `npm run build:play`로 만들고, `dist/play` 폴더에 저장됩니다. 기록과 도장은 쓰는 사람의 브라우저에만 저장됩니다.

## 알아 두기

- **뉴스의 87억 달러, +21%는 예시입니다.** 산업통상자원부와 관세청이 발표한 실제 통계가 아닙니다. 공개한 영상에는 안내 문구를 넣었습니다.
- **차트의 구독자 수도 예시입니다.**
- **광고의 크림은 주문할 수 없습니다.** 용기는 코드로 그린 가상 디자인이고, 효능과 가격은 예시입니다.

## 내 컴퓨터에서 보기

Node.js 20.19 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에 편집 화면이 열립니다. 영상 파일로 만들려면 표의 이름을 넣어 실행합니다. `out` 폴더에 저장됩니다.

```bash
npx remotion render MapStory out/map.mp4
```

문구와 숫자는 `src/Root.tsx`에서 바꿉니다.

## 파일

| 위치 | 내용 |
| --- | --- |
| `src/Root.tsx` | 영상 일곱 편의 크기, 길이, 문구 |
| `src/NewsBrief.tsx`, `src/Chip.tsx` | 뉴스 브리핑, 3D 반도체 |
| `src/DataChart.tsx` | 막대, 선, 순위 차트 |
| `src/ReelsCaption.tsx` | 단어를 따라다니는 노란 박스 자막 |
| `src/CardNews.tsx` | 카드 6장과 그림 |
| `src/ProductPromo.tsx`, `src/CreamJar.tsx` | 제품 광고, 3D 크림 용기 |
| `src/MapStory.tsx`, `src/MapScene.tsx` | 지도 영상, 3D 건물·길·핀과 카메라 |
| `src/map-camera.ts` | 장면 시각, 경로 계산, 놀이방 카메라 |
| `web/` | 영상 놀이방 웹 화면 |
| `scripts/make-*.mjs` | 음악을 만드는 코드 |
| `src/map-stations.json` | 건물 위에 띄우는 역 이름과 위치 (OpenStreetMap) |
| `scripts/map/` | 지도 이미지를 그리는 코드와 데이터 |

## 출처와 라이선스

- **지도와 경로**: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). `public/map.png`, `public/map-ground.png`, `web/public/map.webp`, `web/public/map-ground.webp`, `src/map-stations.json`, `scripts/map/map-data.json`, `src/map-route.ts`, `src/map-buildings.json`은 OpenStreetMap 데이터로 만들었고, 데이터는 [ODbL](https://opendatacommons.org/licenses/odbl/)을 따릅니다. 영상의 출처 표시를 지우면 안 됩니다.
- **3D 지도의 건물 높이**: GIS건물통합정보(서울, 2026-12)에서 가져와 1.5배로 키웠습니다. 10,437동 중 8,987동은 자료의 높이나 층수로, 나머지는 건물 넓이로 정했습니다. `src/map-heights.json`은 `node scripts/map/make-heights.mjs <ZIP 경로>`로 다시 만듭니다.
- **지도 효과**: 길 위의 빛은 [Magic UI](https://github.com/magicuidesign/magicui)의 Animated Beam, 말풍선 회전은 [Swiper](https://github.com/nolimits4web/swiper)의 coverflow를 참고해 새로 썼습니다. 둘 다 MIT이며 고지문은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있습니다.
- **Remotion**: 개인, 직원 3명 이하 회사, 비영리 단체는 무료입니다. 그보다 큰 회사는 유료 라이선스가 필요합니다. [Remotion 라이선스](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)
- **숫자 세기**: Remotion Elements의 [Number Counter](https://www.remotion.dev/elements/data/number-counter/)를 고쳐 썼습니다.
- **글꼴**: Noto Sans KR, [SIL OFL 1.1](public/fonts/NotoSansKR-OFL.txt)
- **음악과 효과음**: 외부 음원 없이 직접 합성했습니다.
- **연출 참고**: [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar)의 스타일 가이드. 놀이방은 Rhythm Game Show의 원칙(굵은 테두리, 작품마다 바뀌는 배경색, 판정 글자)을 참고했고 코드와 그림은 가져오지 않았습니다.
