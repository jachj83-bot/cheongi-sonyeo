import { useEffect, useRef, useState } from 'react';

// 천기소녀 시네마틱 연출 모음 (홈 오프닝 · 홈 첫 화면 · 상품 인트로)
// video를 주면 영상, 없으면 poster 그림에 천천히 다가가는 효과로 대신한다.
// 영상이 새로 생기면 쓰는 쪽에서 video 경로만 넣으면 된다.

const DUST = Array.from({ length: 12 }, (_, i) => ({ l: (i * 29 + 7) % 100, t: (i * 53 + 11) % 100, d: (i * 0.7) % 5 }));

function Media({ video, poster, alt = '', loop = true, then }) {
  const ref = useRef(null);
  const ref2 = useRef(null);
  const [phase, setPhase] = useState(0); // 0 = 한 번 재생, 1 = 이어지는 반복 영상
  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (loop) { v.play().catch(() => {}); return; }
    // 한 번만 재생하는 영상은 오프닝이 떠 있으면 오프닝이 닫힌 뒤에 처음부터 재생한다
    const start = () => { v.currentTime = 0; v.play().catch(() => {}); };
    const t = setTimeout(() => {
      if (document.querySelector('.cm-open')) window.addEventListener('ck-open-done', start, { once: true });
      else start();
    }, 80);
    return () => { clearTimeout(t); window.removeEventListener('ck-open-done', start); };
  }, [video, loop]);
  // 한 번 재생이 끝나면 같은 장면에서 시작하는 반복 영상(then)으로 자연스럽게 넘어간다
  const onEnded = () => {
    const v2 = ref2.current; if (!then || !v2) return;
    v2.currentTime = 0;
    v2.play().then(() => setPhase(1)).catch(() => {});
  };
  if (!video) return <img className="cm-media cm-kb" src={poster} alt={alt} />;
  return (
    <>
      {then && <video ref={ref2} className="cm-media" src={then} muted loop playsInline preload="auto" style={{ opacity: phase ? 1 : 0 }} />}
      <video ref={ref} className="cm-media" src={video} poster={poster} autoPlay={loop} muted loop={loop} playsInline preload="auto" onEnded={onEnded} style={{ opacity: phase ? 0 : 1 }} />
    </>
  );
}

function Sparkles() {
  return (
    <>
      <div className="cm-dust" aria-hidden="true">{DUST.map((d, i) => <i key={i} style={{ left: d.l + '%', top: d.t + '%', animationDelay: d.d + 's' }} />)}</div>
    </>
  );
}

// 홈에 들어올 때마다 나오는 오프닝(새로고침·새 방문 포함). 같은 화면 안에서 페이지를 오갈 때는 다시 나오지 않는다.
let openedThisLoad = false;
export function OpeningIntro({ video, poster, title = '천기소녀', line = '하늘의 기운을 펼치는 중이에요', storageKey = 'ck_open' }) {
  const [show, setShow] = useState(false);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    if (openedThisLoad) return;
    openedThisLoad = true;
    setShow(true);
  }, []);
  useEffect(() => {
    if (!show) return;
    // 영상은 끝나기 직전에 스스로 사라지고, 이 타이머는 영상이 멈췄을 때를 위한 안전장치
    const t = setTimeout(close, video ? 8000 : 4300);
    return () => clearTimeout(t);
  }, [show]);
  function close() {
    setShow(false);
    window.dispatchEvent(new Event('ck-open-done'));
  }
  if (!show) return null;
  return (
    <div className={'cm-open' + (fade ? ' cm-fade' : '')} onClick={close} role="dialog" aria-label="오프닝" style={{ '--out': video ? '999s' : '3.6s', backgroundImage: `url(${poster})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {video
        ? <video className="cm-media" src={video} poster={poster} autoPlay muted playsInline onEnded={close}
            onTimeUpdate={(e) => { const v = e.currentTarget; if (!fade && v.duration && v.duration - v.currentTime < 0.65) setFade(true); }} />
        : <img className="cm-media cm-walk" src={poster} alt="" />}
      <span className="cm-shade" />
      <Sparkles />
      <div className="cm-open-copy">
        <p className="cm-open-line">{line}</p>
        <p className="cm-open-title">{title}</p>
      </div>
      <button className="cm-skip" onClick={(e) => { e.stopPropagation(); close(); }}>건너뛰기 ›</button>
    </div>
  );
}

// 화면 가득 천기소녀가 움직이는 첫 화면
// loop={false}: 영상을 한 번만 재생하고 마지막 장면에서 멈춘다
export function CinemaHero({ video, poster, kicker, lines = [], sub, cta, onCta, loop = true, then }) {
  return (
    <section className="cm-hero">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <Media video={video} poster={poster} alt="천기소녀" loop={loop} then={then} />
      <span className="cm-top" /><span className="cm-bottom" />
      <Sparkles />
      <div className="cm-copy">
        {kicker && <p className="cm-kicker">{kicker}</p>}
        <h1 className="cm-h1">{lines.map((l, i) => <span key={i} style={{ animationDelay: 0.6 + i * 0.35 + 's' }} dangerouslySetInnerHTML={{ __html: l }} />)}</h1>
        {sub && <p className="cm-sub">{sub}</p>}
        {cta && <button className="cm-cta" onClick={onCta}><span>✦</span>{cta}<span>✦</span></button>}
        <span className="cm-hint">아래로</span>
      </div>
    </section>
  );
}

// 상품 페이지 인트로: 첫 장면 → 버튼 → 스토리 컷(눌러서 계속) → onDone
export function StoryIntro({ video, poster, kicker, lines = [], cta, scenes = [], onDone }) {
  const [i, setI] = useState(-1); // -1 = 첫 장면
  const next = () => (i + 1 < scenes.length ? setI(i + 1) : onDone());
  const sc = i >= 0 ? scenes[i] : null;
  return (
    <div className="cm-story" onClick={i >= 0 ? next : undefined}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {i < 0
        ? <Media video={video} poster={poster} />
        : sc.video ? <video key={i} className="cm-media" src={sc.video} poster={sc.img} autoPlay muted loop playsInline /> : <img key={i} className="cm-media cm-kb" src={sc.img} alt="" />}
      <span className="cm-top" /><span className="cm-bottom" />
      <Sparkles />
      {i < 0 ? (
        <div className="cm-copy">
          {kicker && <p className="cm-kicker">{kicker}</p>}
          <h1 className="cm-h1">{lines.map((l, k) => <span key={k} style={{ animationDelay: 0.5 + k * 0.35 + 's' }} dangerouslySetInnerHTML={{ __html: l }} />)}</h1>
          <button className="cm-cta" onClick={() => (scenes.length ? setI(0) : onDone())}><span>✦</span>{cta}<span>✦</span></button>
        </div>
      ) : (
        <div className="cm-copy cm-scene" key={'t' + i}>
          {sc.lines.map((l, k) => <p key={k} className="cm-line" style={{ animationDelay: 0.2 + k * 0.5 + 's' }}>{l}</p>)}
          <p className="cm-tap">눌러서 계속 ▸</p>
        </div>
      )}
      <button className="cm-skip" onClick={(e) => { e.stopPropagation(); onDone(); }}>{i < 0 ? '바로 입력하기 ›' : '건너뛰기 ›'}</button>
    </div>
  );
}

const CSS = `
:root{color-scheme:dark}
.cm-hero,.cm-story,.cm-open{position:relative;overflow:hidden;background:#0d0b22;color:#fff;font-family:'Noto Sans KR',sans-serif;word-break:keep-all}
.cm-hero{height:100svh;min-height:600px;max-height:920px}
.cm-story{height:calc(100svh - 57px);min-height:560px;cursor:pointer}
.cm-open{position:fixed;inset:0;z-index:2000;animation:cmOut .7s ease forwards;animation-delay:var(--out,999s)}
.cm-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:55% 30%}
.cm-kb{animation:cmKb 16s ease-in-out infinite alternate}
.cm-walk{animation:cmWalk 4.2s cubic-bezier(.3,0,.2,1) forwards}
@keyframes cmKb{from{transform:scale(1.02)}to{transform:scale(1.14) translate(-1.5%,-2%)}}
@keyframes cmWalk{from{transform:scale(.82) translateY(6%);filter:brightness(.4) blur(2px);opacity:0}25%{opacity:1}to{transform:scale(1.05);filter:none}}
.cm-open.cm-fade{animation:cmOut .6s ease forwards;animation-delay:0s}
@keyframes cmOut{to{opacity:0;visibility:hidden}}
.cm-top{position:absolute;inset:0 0 auto;height:130px;background:linear-gradient(#0d0b22e0,transparent)}
.cm-bottom{position:absolute;inset:auto 0 0;height:62%;background:linear-gradient(transparent,#0d0b22c8 40%,#0d0b22 92%)}
.cm-shade{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,transparent 30%,#0d0b22cc 85%)}
.cm-stars i{position:absolute;border-radius:50%;background:#fff;animation:cmTw 3s ease-in-out infinite}
.cm-dust i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff1bf;box-shadow:0 0 8px 2px #ffd56a88;animation:cmDrift 7s ease-in-out infinite}
@keyframes cmDrift{0%,100%{opacity:.15;transform:translateY(0)}50%{opacity:.6;transform:translateY(-18px)}}
@keyframes cmTw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
.cm-copy{position:absolute;left:0;right:0;bottom:32px;padding:0 22px;text-align:center;max-width:560px;margin:0 auto}
.cm-kicker{display:inline-block;font-size:11px;letter-spacing:.16em;color:#f2cf6b;border:1px solid #f2cf6b66;border-radius:14px;padding:4px 12px;background:#0d0b2299;opacity:0;animation:cmUp .8s ease .3s forwards}
.cm-h1{margin-top:12px;font-size:clamp(22px,7.4vw,31px);word-break:keep-all;line-height:1.36;font-weight:800;text-shadow:0 2px 16px #000d}
.cm-h1 span{display:block;opacity:0;animation:cmUp .9s ease forwards}
/* 글자 그라데이션(background-clip)은 일부 휴대폰 다크 모드에서 글자가 사라져서 단색 금빛 + 빛번짐으로 */
.cm-h1 em{font-style:normal;color:#F2CF6B;text-shadow:0 0 18px rgba(242,207,107,.45),0 2px 12px rgba(0,0,0,.85)}
@keyframes cmShine{to{background-position:200% 0}}
@keyframes cmUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.cm-sub{margin-top:10px;font-size:14px;color:#ede9f2cc;opacity:0;animation:cmUp .8s ease 1.4s forwards}
.cm-cta{position:relative;margin-top:20px;display:inline-flex;align-items:center;gap:10px;background:linear-gradient(180deg,#f6d77c,#c99a3a);color:#1a1408;font-weight:700;font-size:17px;padding:16px 30px;border:none;border-radius:32px;box-shadow:0 0 0 3px #0d0b22,0 0 0 4px #f2cf6b99,0 10px 30px #f2cf6b55;font-family:inherit;opacity:0;animation:cmUp .8s ease 1.7s forwards,cmPulse 2.6s ease-in-out 2.6s infinite;overflow:hidden;cursor:pointer}
.cm-cta span{font-size:12px;color:#7a4f12}
.cm-cta::after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(90deg,transparent,#fff8,transparent);transform:skewX(-20deg);animation:cmSweep 3.4s ease-in-out 2.6s infinite}
@keyframes cmPulse{50%{transform:scale(1.04)}}@keyframes cmSweep{0%{left:-60%}60%,100%{left:130%}}
.cm-hint{display:block;margin-top:14px;font-size:11px;color:#ede9f288;animation:cmBob 1.8s ease-in-out infinite}
.cm-hint::after{content:'';display:block;width:8px;height:8px;margin:4px auto 0;border-right:1.5px solid #ede9f288;border-bottom:1.5px solid #ede9f288;transform:rotate(45deg)}
@keyframes cmBob{50%{transform:translateY(5px)}}
.cm-scene{bottom:70px}
.cm-line{font-size:19px;line-height:1.6;color:#fff;text-shadow:0 2px 12px #000d;opacity:0;animation:cmUp .9s ease forwards}
.cm-tap{margin-top:18px;font-size:12px;color:#f2cf6bcc;animation:cmBob 1.6s ease-in-out infinite}
.cm-skip{position:absolute;top:16px;right:14px;z-index:3;background:#0d0b2288;border:1px solid #e8c87e66;color:#f2cf6b;border-radius:16px;padding:6px 12px;font-size:12px;font-family:inherit;cursor:pointer}
.cm-open-copy{position:absolute;left:0;right:0;bottom:16%;text-align:center}
.cm-open-line{color:#f2cf6b;font-size:15px;opacity:0;animation:cmUp .7s ease 1.4s forwards}
.cm-open-title{font-size:32px;font-weight:800;letter-spacing:.1em;margin-top:6px;opacity:0;animation:cmUp .7s ease 1.8s forwards;text-shadow:0 0 24px #f2cf6b88}
@media (max-width:760px){.cm-hero .cm-copy,.cm-story .cm-copy{bottom:84px}.cm-story .cm-scene{bottom:110px}.cm-hero{height:calc(100svh - 64px)}.cm-hero .cm-hint{display:none}}
@media (prefers-reduced-motion: reduce){.cm-hero *,.cm-story *{animation:none!important}.cm-h1 span,.cm-kicker,.cm-sub,.cm-cta{opacity:1}}
`;
