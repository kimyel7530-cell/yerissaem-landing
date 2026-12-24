/* ==========================================================================
   교육의 美 × 예리쌤 랜딩 — 설정 파일 (config)
   --------------------------------------------------------------------------
   · 상담 신청은 지금처럼 Netlify Forms 로 전송되고(메일 알림 유지),
     아래 notifyWebhookUrl 이 비어 있지 않으면 같은 내용을
     텔레그램 중계(Google Apps Script 또는 Cloudflare Worker)로도 한 번 더 보냅니다.
   · 사용법: 배포-및-유입체크-안내.md 의 "텔레그램" 항목 참고.
   ========================================================================== */
window.LANDING_CONFIG = {
  // 텔레그램 알림을 켜려면 여기에만 주소를 넣으세요 (Google Apps Script 웹앱 .../exec 또는 Cloudflare Worker URL).
  // 비워 두면 알림 꺼짐 — Netlify 폼 전송에는 아무 영향 없음.
  notifyWebhookUrl: "https://script.google.com/macros/s/AKfycbzo0_bGd72e4wO7FTv1xWlU7J6Knwh-dhU9XM45Cmq_Q-Ey91Jaj--q4_lwBIRvZkoRLw/exec",

  // (선택) GAS 코드의 SECRET 과 같은 값을 넣으면, 낯선 사람이 이 주소로 장난치는 걸 걸러낼 수 있어요.
  notifySecret: "",

  // (선택) 알림 제목 앞에 붙는 사이트 이름
  siteName: "교육의 美 랜딩",

  // 상담 연락처 (바꿀 일 없으면 그대로)
  phone: "01023271094",
  kakaoUrl: "https://pf.kakao.com/_xoIxbMX"
};
