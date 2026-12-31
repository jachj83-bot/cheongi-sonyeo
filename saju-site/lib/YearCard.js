import { useState } from 'react';

// 신년운세 저장용 한 장 (1080x1920). card = { year, motto, good:[{month,tag}], care:[{month,tag}] }
const GOLD = '#E8C87E';
const INK = '#EDE9F2';
const SERIF = "'Noto Serif KR', serif";
const SANS = "'Noto Sans KR', sans-serif";

function loadImage(src) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function drawYearCard({ card, name }) {
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  // 글씨체는 화면에 쓰인 굵기만 내려받으므로 그림에 쓸 글자를 먼저 불러온다
  const text = `${name || ''}님의${card.year}년${card.motto}돈 들어오는 달 ·좋은 달조심할 달0123456789월${card.good.concat(card.care).map(m => m.month + m.tag).join('')}`;
  try { await Promise.all([document.fonts.load(`700 80px ${SERIF}`, text), document.fonts.load(`500 40px ${SANS}`, text), document.fonts.ready]); } catch {}

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0B0A1F'); bg.addColorStop(0.6, '#1a1238'); bg.addColorStop(1, '#0B0A1F');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const img = await loadImage(card.year === '2027' ? '/svc3/y2027.webp' : '/svc3/y2026.webp');
  if (img) {
    const ih = 813, iw = img.width * ih / img.height;
    ctx.drawImage(img, (W - iw) / 2, 0, iw, ih);
    const fade = ctx.createLinearGradient(0, 520, 0, ih + 2);
    fade.addColorStop(0, 'rgba(18,14,42,0)'); fade.addColorStop(1, 'rgba(18,14,42,1)');
    ctx.fillStyle = fade; ctx.fillRect(0, 520, W, ih - 518);
    const under = ctx.createLinearGradient(0, ih, 0, H);
    under.addColorStop(0, 'rgb(18,14,42)'); under.addColorStop(0.5, '#1a1238'); under.addColorStop(1, '#0B0A1F');
    ctx.fillStyle = under; ctx.fillRect(0, ih, W, H - ih);
  }

  ctx.textAlign = 'center';
  const fit = (t, max, size, weight, fam) => { let s = size; do { ctx.font = `${weight} ${s}px ${fam}`; s -= 2; } while (ctx.measureText(t).width > max && s > 24); };
  ctx.fillStyle = 'rgba(237,233,242,0.85)';
  const who = `${name || '나'}님의 ${card.year}년`;
  fit(who, 900, 50, 500, SANS);
  ctx.fillText(who, W / 2, 850);
  ctx.fillStyle = GOLD;
  fit(card.motto, 960, 88, 700, SERIF);
  ctx.fillText(card.motto, W / 2, 958);

  const block = (y, title, list, col, fill) => {
    ctx.fillStyle = col;
    ctx.font = `700 46px ${SERIF}`;
    ctx.fillText(title, W / 2, y);
    const w = 306, gap = 21, x0 = (W - w * 3 - gap * 2) / 2;
    list.forEach((m, i) => {
      const x = x0 + i * (w + gap);
      rr(ctx, x, y + 34, w, 236, 28);
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 92px ${SERIF}`;
      ctx.fillText(`${m.month}월`, x + w / 2, y + 160);
      ctx.fillStyle = col;
      fit(m.tag, w - 28, 34, 500, SANS);
      ctx.fillText(m.tag, x + w / 2, y + 228);
    });
  };
  if (card.money?.length) {
    const t = `돈 들어오는 달  ${card.money.map(m => `${m}월`).join(' · ')}`;
    ctx.font = `700 52px ${SERIF}`;
    const bw = ctx.measureText(t).width + 100;
    rr(ctx, (W - bw) / 2, 1024, bw, 96, 48);
    ctx.fillStyle = GOLD; ctx.fill();
    ctx.fillStyle = '#1a1238';
    ctx.fillText(t, W / 2, 1090);
  }
  block(1200, '좋은 달', card.good, GOLD, 'rgba(232,200,126,0.10)');
  block(1528, '조심할 달', card.care, '#F0A0A8', 'rgba(240,160,168,0.08)');

  ctx.fillStyle = 'rgba(237,233,242,0.6)';
  ctx.font = `500 32px ${SANS}`;
  ctx.fillText('cheongisonyeo.com 에서 내 2027년 보기'.replace('2027', card.year), W / 2, 1868);

  return new Promise(resolve => cv.toBlob(b => resolve(b), 'image/png'));
}

export default function YearCard({ card, name }) {
  const [state, setState] = useState('');
  const [img, setImg] = useState(null);
  if (!card || !Array.isArray(card.good) || !Array.isArray(card.care)) return null;

  const save = async () => {
    if (state === 'saving') return;
    setState('saving');
    try {
      const blob = await drawYearCard({ card, name });
      const file = new File([blob], `cheongi_${card.year}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `천기소녀 · 나의 ${card.year}년` }); setState('done'); return; }
        catch (e) { if (e && e.name === 'AbortError') { setState(''); return; } }
      }
      // 인스타·카톡 안에서는 다운로드가 안 되므로 크게 띄워 꾹 눌러 저장하게 한다
      if (/Instagram|KAKAOTALK|FBAN|FBAV|FB_IAB|Line\/|NAVER\(inapp|everytimeApp|DaumApps|Threads/i.test(navigator.userAgent || '')) {
        setImg(await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); }));
        setState('');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setState('done');
    } catch { setState('error'); }
  };

  const Row = ({ title, list, col }) => (
    <div style={{ marginTop: '16px' }}>
      <div style={{ fontSize: '13px', fontWeight: 700, color: col, marginBottom: '8px' }}>{title}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
        {list.map(m => (
          <div key={m.month} style={{ border: `1px solid ${col}88`, borderRadius: '10px', padding: '12px 4px', background: `${col}12` }}>
            <div style={{ fontFamily: SERIF, fontSize: '22px', fontWeight: 700, color: INK }}>{m.month}월</div>
            <div style={{ fontSize: '11px', color: col, marginTop: '4px', wordBreak: 'keep-all', lineHeight: 1.4 }}>{m.tag}</div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ background: 'linear-gradient(180deg,#1a1238,#0f0c26)', border: `1px solid ${GOLD}66`, borderRadius: '12px', padding: '22px 16px', marginBottom: '20px', textAlign: 'center' }}>
      <div style={{ fontSize: '13px', color: 'rgba(237,233,242,.7)' }}>{name || '나'}님의 {card.year}년</div>
      <div style={{ fontFamily: SERIF, fontSize: '23px', fontWeight: 700, color: GOLD, marginTop: '4px', wordBreak: 'keep-all' }}>{card.motto}</div>
      {card.money?.length > 0 && (
        <div style={{ display: 'inline-block', marginTop: '14px', background: GOLD, color: '#1a1238', borderRadius: '20px', padding: '8px 18px', fontFamily: SERIF, fontSize: '16px', fontWeight: 700 }}>
          돈 들어오는 달 {card.money.map(m => `${m}월`).join(' · ')}
        </div>
      )}
      <Row title="좋은 달" list={card.good} col={GOLD} />
      <Row title="조심할 달" list={card.care} col="#F0A0A8" />
      <button onClick={save} style={{ marginTop: '18px', width: '100%', height: '48px', borderRadius: '24px', border: 'none', background: GOLD, color: '#0B0A1F', fontSize: '15px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
        {state === 'saving' ? '이미지 만드는 중...' : '이미지로 저장하기'}
      </button>
      {state === 'done' && <div style={{ fontSize: '12px', color: GOLD, marginTop: '8px' }}>저장됐어요. 그 달이 오면 꺼내 보세요</div>}
      {state === 'error' && <div style={{ fontSize: '12px', color: '#ff8b8b', marginTop: '8px' }}>이미지를 만들지 못했어요. 다시 눌러 주세요</div>}
      {img && (
        <div role="dialog" aria-label="이미지 저장" onClick={() => setImg(null)} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(5,4,15,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '380px' }}>
            <div style={{ fontSize: '15px', color: GOLD, fontWeight: 700, marginBottom: '10px' }}>이미지를 꾹 눌러서 저장하세요</div>
            <img src={img} alt={`나의 ${card.year}년`} style={{ width: '100%', maxHeight: '68vh', objectFit: 'contain', borderRadius: '10px' }} />
            <button onClick={() => setImg(null)} style={{ marginTop: '10px', width: '100%', height: '44px', borderRadius: '22px', border: 'none', background: GOLD, color: '#0B0A1F', fontSize: '14px', fontWeight: 700, fontFamily: 'inherit' }}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}
