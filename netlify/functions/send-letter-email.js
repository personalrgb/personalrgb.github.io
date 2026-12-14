// 결과지 이미지를 이메일로 보낸다. Resend(https://resend.com) API를 쓴다 —
// RESEND_API_KEY는 Netlify 대시보드(Site settings > Environment variables)에
// 등록해야 한다 — 절대 코드/저장소에 직접 적지 않는다.
// 발신 주소(FROM)는 personalrgb.com 도메인을 Resend에 인증한 뒤
// "Personal RGB <results@personalrgb.com>"처럼 바꾸는 게 좋다 — 인증 전
// onboarding@resend.dev로는 발송 제한이 있을 수 있다(Resend 대시보드 안내 참고).
const FROM = 'Personal RGB <onboarding@resend.dev>';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ ok: false, message: 'Method Not Allowed' }) };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ ok: false, message: 'RESEND_API_KEY not configured' }) };
  }

  let email, seasonName, imageBase64;
  try {
    ({ email, seasonName, imageBase64 } = JSON.parse(event.body || '{}'));
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ ok: false, message: 'Invalid JSON' }) };
  }
  if (!email || !imageBase64) {
    return { statusCode: 400, body: JSON.stringify({ ok: false, message: 'email/imageBase64 required' }) };
  }

  const safeSeasonName = (seasonName || '').toString().slice(0, 40);
  const html = `
    <div style="font-family:'Noto Sans KR',sans-serif;max-width:480px;margin:0 auto;padding:32px 20px;color:#222;">
      <p style="font-size:12px;letter-spacing:0.08em;color:#999;margin:0 0 4px;">PERSONAL RGB</p>
      <h1 style="font-size:20px;margin:0 0 16px;">${safeSeasonName} 타입 진단 결과</h1>
      <p style="font-size:14px;line-height:1.6;color:#444;">요청하신 퍼스널 컬러 진단 결과지를 첨부해드려요. 첨부된 이미지에서 전체 내용을 확인하실 수 있어요.</p>
      <p style="font-size:12px;color:#999;margin-top:32px;">personalrgb.com · 문의 moyah1128@gmail.com</p>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to: [email],
      subject: `퍼스널 컬러 진단 결과 — ${safeSeasonName} 타입`,
      html,
      attachments: [
        {
          filename: `personal-rgb-${safeSeasonName || 'result'}.png`,
          content: imageBase64,
        },
      ],
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    return { statusCode: 502, body: JSON.stringify({ ok: false, message }) };
  }
  return { statusCode: 200, body: JSON.stringify({ ok: true }) };
};
