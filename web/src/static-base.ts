// 영상 코드의 staticFile()이 하위 폴더에 올린 자료도 찾도록 기준 주소를 정한다
window.remotion_staticBase = new URL(
  ".",
  window.location.href,
).pathname.replace(/\/$/, "");

export {};
