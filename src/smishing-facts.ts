/**
 * 영상에 나오는 사실과 출처. 2026-12-28에 원문을 열어 대조했다.
 * 문장은 옮겨 쓰지 않고 새로 썼다.
 */
export const FACTS = {
  /**
   * 문자사기(스미싱) 신고(접수)·차단 현황, 단위: 건. 피해 건수가 아니다.
   * 관계부처합동 보도자료 2025.1.19 2쪽
   * https://www.kmcc.go.kr/download.do?fileSeq=60276
   */
  yearly: [
    { label: "2022년", value: 37122 },
    { label: "2023년", value: 503300 },
    { label: "2024년", value: 2196469 },
  ],
  yearlySource: "과학기술정보통신부 · KISA, 2025.1.19 발표",
  /**
   * 2023~2025년 누적 비중
   * https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000133&menuNo=205020&nttId=71966
   */
  types: [
    { label: "정부·공공기관 사칭", sub: "과태료, 범칙금", value: 53.4 },
    { label: "SNS 기업 사칭", sub: "계정 탈취", value: 29.2 },
    { label: "지인 사칭", sub: "청첩장, 부고장", value: 13.1 },
  ],
  typesSource: "KISA 보호나라, 2026.2.12",
  /**
   * 링크를 누른 것만으로는 감염되지 않고, 앱을 설치하면 점검이 필요하다.
   * 악성 앱이 주소록으로 다른 사람에게 비슷한 문자를 보낼 수 있다.
   * https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000133&menuNo=205021&nttId=71862
   */
  appSource: "KISA 보호나라, 2025.9.7",
  /**
   * 비행기 모드·전원 끄기, 지급정지: https://www.fss.or.kr/fss/main/contents.do?menuNo=200365
   * 1394·112, 다른 전화로 신고, 백신·초기화: https://www.korea.kr/multi/visualNewsView.do?newsId=148973197
   * 소액결제 내역: 위 KISA 2025.9.7
   */
  stepsSource: "금융위 · 금융감독원 · KISA 안내를 바탕으로 정리",
  /**
   * 118: https://kisa.or.kr/118
   * 스미싱 확인서비스: https://www.boho.or.kr/kr/subPage.do?menuNo=205116
   */
  helpSource: "KISA",
} as const;
