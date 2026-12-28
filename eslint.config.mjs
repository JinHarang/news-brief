import { config } from "@remotion/eslint-config-flat";

export default [
  ...config,
  {
    // 놀이방은 영상으로 뽑지 않는 일반 웹 화면이라 렌더 전용 규칙을 끈다
    files: ["web/**"],
    rules: {
      "@remotion/deterministic-randomness": "off",
      "@remotion/warn-native-media-tag": "off",
      "@remotion/no-string-assets": "off",
    },
  },
];
