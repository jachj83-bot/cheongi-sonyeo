import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import PageHero from '../lib/PageHero';
import { CardBack, CARD_BACK_CSS } from '../lib/CardBack';

const HOURS = [
  { label: '자시', desc: '23:30~01:30', value: '자시' },
  { label: '축시', desc: '01:30~03:30', value: '축시' },
  { label: '인시', desc: '03:30~05:30', value: '인시' },
  { label: '묘시', desc: '05:30~07:30', value: '묘시' },
  { label: '진시', desc: '07:30~09:30', value: '진시' },
  { label: '사시', desc: '09:30~11:30', value: '사시' },
  { label: '오시', desc: '11:30~13:30', value: '오시' },
  { label: '미시', desc: '13:30~15:30', value: '미시' },
  { label: '신시', desc: '15:30~17:30', value: '신시' },
  { label: '유시', desc: '17:30~19:30', value: '유시' },
  { label: '술시', desc: '19:30~21:30', value: '술시' },
  { label: '해시', desc: '21:30~23:30', value: '해시' },
  { label: '모름', desc: '시간 불명', value: '모름' },
];

const TAROT_CARDS = [
  { name: '바보', nameEn: 'The Fool', img: '/cheongi_tarot_00_fool.jpg' },
  { name: '마법사', nameEn: 'The Magician', img: '/cheongi_tarot_01_magician.jpg' },
  { name: '여사제', nameEn: 'The High Priestess', img: '/cheongi_tarot_02_high_priestess.jpg' },
  { name: '여황제', nameEn: 'The Empress', img: '/cheongi_tarot_03_empress.jpg' },
  { name: '황제', nameEn: 'The Emperor', img: '/cheongi_tarot_04_emperor.jpg' },
  { name: '교황', nameEn: 'The Hierophant', img: '/cheongi_tarot_05_hierophant.jpg' },
  { name: '연인', nameEn: 'The Lovers', img: '/cheongi_tarot_06_lovers.jpg' },
  { name: '전차', nameEn: 'The Chariot', img: '/cheongi_tarot_07_chariot.jpg' },
  { name: '힘', nameEn: 'Strength', img: '/cheongi_tarot_08_strength.jpg' },
  { name: '은둔자', nameEn: 'The Hermit', img: '/cheongi_tarot_09_hermit.jpg' },
  { name: '운명의 수레바퀴', nameEn: 'Wheel of Fortune', img: '/cheongi_tarot_10_wheel.jpg' },
  { name: '정의', nameEn: 'Justice', img: '/cheongi_tarot_11_justice.jpg' },
  { name: '매달린 사람', nameEn: 'The Hanged Man', img: '/cheongi_tarot_12_hanged_man.jpg' },
  { name: '죽음', nameEn: 'Death', img: '/cheongi_tarot_13_death.jpg' },
  { name: '절제', nameEn: 'Temperance', img: '/cheongi_tarot_14_temperance.jpg' },
  { name: '악마', nameEn: 'The Devil', img: '/cheongi_tarot_15_devil.jpg' },
  { name: '탑', nameEn: 'The Tower', img: '/cheongi_tarot_16_tower.jpg' },
  { name: '별', nameEn: 'The Star', img: '/cheongi_tarot_17_star.jpg' },
  { name: '달', nameEn: 'The Moon', img: '/cheongi_tarot_18_moon.jpg' },
  { name: '태양', nameEn: 'The Sun', img: '/cheongi_tarot_19_sun.jpg' },
  { name: '심판', nameEn: 'Judgement', img: '/cheongi_tarot_20_judgement.jpg' },
  { name: '세계', nameEn: 'The World', img: '/cheongi_tarot_21_world.jpg' },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LOADING_MESSAGES = [
  '사주와 카드의 기운을 함께 읽고 있어요...',
  '두 가지 신호를 하나로 엮어보는 중이에요...',
  '거의 다 왔어요, 조금만 기다려주세요...',
];

const PRICE = 24900;

function makeOrderId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'ord-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

export default function Tonghap() {
  const router = useRouter();
  const [step, setStep] = useState('input');
  const [form, setForm] = useState({ name: '', year: '', month: '', day: '', hour: '', gender: '', calendar: '양력', worry: '' });
  const [error, setError] = useState('');
  const [deck, setDeck] = useState([]);
  const [picked, setPicked] = useState([]); // 고른 순서대로 과거·현재·미래
  const [result, setResult] = useState('');
  const [preview, setPreview] = useState('');
  const [locked, setLocked] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [phone, setPhone] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    if (!loading) { setLoadingMsgIdx(0); return; }
    const timer = setInterval(() => {
      setLoadingMsgIdx(i => Math.min(i + 1, LOADING_MESSAGES.length - 1));
    }, 3000);
    return () => clearInterval(timer);
  }, [loading]);

  // 결제창에서 돌아왔을 때 결제 확인 폴링
  useEffect(() => {
    if (!router.isReady) return;
    const oid = router.query.orderId;
    if (!oid) return;
    setOrderId(oid);
    setStep('result');
    setRestoring(true);
    pollReveal(oid, 0);
  }, [router.isReady]);

  const pollReveal = async (oid, attempt) => {
    try {
      const res = await fetch('/api/payapp/reveal?orderId=' + encodeURIComponent(oid));
      if (res.status === 200) {
        const data = await res.json();
        if (data.paid && data.stash) {
          setResult(data.stash.full || '');
          setLocked(false);
          if (data.stash.meta) {
            setForm(f => ({ ...f, name: data.stash.meta.name, year: data.stash.meta.year, month: data.stash.meta.month, day: data.stash.meta.day }));
            const metaCards = Array.isArray(data.stash.meta.cards) && data.stash.meta.cards.length
              ? data.stash.meta.cards
              : [{ name: data.stash.meta.card, reversed: data.stash.meta.reversed, position: '지금' }];
            setPicked(metaCards.map(mc => {
              const matched = TAROT_CARDS.find(c => c.name === mc.name);
              return matched ? { ...matched, reversed: !!mc.reversed, position: mc.position } : null;
            }).filter(Boolean));
          }
          setRestoring(false);
          return;
        }
      }
    } catch {}
    if (attempt < 20) {
      setTimeout(() => pollReveal(oid, attempt + 1), 1500);
    } else {
      setRestoring(false);
      setPayError('결제 확인이 늦어지고 있어요. 잠시 후 새로고침 해주세요.');
    }
  };

  const S = {
    input: { width: '100%', background: 'rgba(232,200,126,0.06)', border: '1px solid rgba(232,200,126,0.2)', borderRadius: '4px', padding: '14px 16px', color: '#EDE9F2', fontSize: '15px', outline: 'none', fontFamily: 'inherit' },
    selectBtn: (active) => ({ padding: '10px 6px', background: active ? 'rgba(232,200,126,0.15)' : 'rgba(232,200,126,0.04)', border: `1px solid ${active ? 'rgba(232,200,126,0.6)' : 'rgba(232,200,126,0.12)'}`, borderRadius: '4px', color: active ? '#E8C87E' : 'rgba(237,233,242,0.5)', cursor: 'pointer', textAlign: 'center', fontSize: '13px', fontWeight: active ? '600' : '400', fontFamily: 'inherit' }),
    label: { display: 'block', fontSize: '11px', color: 'rgba(232,200,126,0.5)', marginBottom: '8px', letterSpacing: '2px' },
    select: { width: '100%', background: 'rgba(232,200,126,0.06)', border: '1px solid rgba(232,200,126,0.2)', borderRadius: '4px', padding: '14px 16px', color: '#EDE9F2', fontSize: '14px', outline: 'none', fontFamily: 'inherit', cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' },
  };

  const goToCards = () => {
    if (!form.name || !form.year || !form.month || !form.day || !form.gender || !form.hour) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    setError('');
    setDeck(shuffle(TAROT_CARDS).map(c => ({ ...c, reversed: Math.random() > 0.7 })));
    setPicked([]);
    setStep('pick');
  };

  const POSITIONS = ['과거', '현재', '미래'];

  const pickCard = (card, idx) => {
    if (picked.length >= 3 || picked.some(p => p.deckIdx === idx)) return;
    const next = [...picked, { ...card, deckIdx: idx, position: POSITIONS[picked.length] }];
    setPicked(next);
    if (next.length === 3) setTimeout(() => runReading(next), 450);
  };

  const runReading = async (cards) => {
    setStep('result');
    window.scrollTo({ top: 0 });
    setLoading(true);
    const oid = makeOrderId();
    setOrderId(oid);
    try {
      const res = await fetch('/api/saju', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'tonghap_tarot',
          ...form,
          cards: cards.map(c => ({ name: c.name, nameEn: c.nameEn, reversed: c.reversed })),
          card: cards[0].name,
          cardEn: cards[0].nameEn,
          reversed: cards[0].reversed,
          orderId: oid
        })
      });
      const data = await res.json();
      if (data.locked) {
        setPreview(data.preview || '');
        setLocked(true);
      } else {
        setResult(data.full || data.preview || '분석 결과를 불러올 수 없습니다.');
        setLocked(false);
      }
      setLoading(false);
    } catch {
      setResult('잠시 후 다시 시도해주세요.');
      setLoading(false);
    }
  };

  const startPayment = async () => {
    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 9) {
      setPayError('휴대폰번호를 정확히 입력해주세요.');
      return;
    }
    setPaying(true); setPayError('');
    try {
      const res = await fetch('/api/payapp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          goodname: '사주+타로 통합분석 전체보기',
          price: PRICE,
          recvphone: phoneDigits,
          returnPath: `/tonghap?orderId=${orderId}`,
        })
      });
      const data = await res.json();
      if (res.status === 401 && data.needLogin) {
        window.location.href = '/login?callbackUrl=' + encodeURIComponent(window.location.pathname + window.location.search);
        return;
      }
      if (!res.ok || !data.payurl) {
        setPayError(data.error || '결제 요청에 실패했어요.');
        setPaying(false);
        return;
      }
      window.location.href = data.payurl;
    } catch {
      setPayError('결제 요청 중 오류가 발생했어요.');
      setPaying(false);
    }
  };

  return (
    <>
      <Head>
        <title>사주+타로 통합분석 — 천기소녀</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600;700&family=Noto+Serif+KR:wght@300;400;700&family=Noto+Sans+KR:wght@300;400;500&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #0B0A1F; color: #EDE9F2; font-family: 'Noto Sans KR', sans-serif; }
          input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
          select option { background: #0B0A1F; color: #EDE9F2; }
          .tcard { transition: transform 0.2s; cursor: pointer; }
          .tcard:hover { transform: translateY(-4px); }
          ${CARD_BACK_CSS}
        `}</style>
      </Head>

      <div style={{position:'sticky',top:0,zIndex:100,background:'rgba(11,10,31,0.95)',backdropFilter:'blur(12px)',borderBottom:'1px solid rgba(232,200,126,0.1)',padding:'16px 24px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <a href="/" style={{display:'flex',alignItems:'center',gap:'10px',textDecoration:'none'}}>
          <img src="/logo_symbol.png" alt="천기소녀" style={{width:'26px',height:'26px',objectFit:'contain'}} />
          <div style={{fontFamily:"'Cormorant Garamond', 'Noto Serif KR', serif",fontSize:'17px',color:'#E8C87E',fontWeight:'600',letterSpacing:'2px'}}>천기소녀</div>
        </a>
        <div style={{fontSize:'12px',color:'rgba(196,154,232,0.7)',letterSpacing:'1px'}}>✦ 사주+타로 통합</div>
      </div>

      {step === 'input' && (
        <div style={{minHeight:'100vh',background:'#0B0A1F'}}>
          <div style={{maxWidth:'480px',margin:'0 auto',padding:'24px 20px 80px'}}>
            <PageHero img="tonghap" alt="사주+타로 통합 분석" accent="#c49ae8" />
            <div style={{fontSize:'10px',letterSpacing:'4px',color:'rgba(196,154,232,0.5)',marginBottom:'12px'}}>가장 정밀한 통합 분석</div>
            <h2 style={{fontFamily:"'Cormorant Garamond', 'Noto Serif KR', serif",fontSize:'30px',fontWeight:'600',marginBottom:'8px',color:'#E8C87E',letterSpacing:'-0.5px'}}>사주로 흐름을,<br/>타로로 지금을 봅니다</h2>
            <p style={{fontSize:'12px',color:'rgba(237,233,242,0.3)',marginBottom:'36px',letterSpacing:'1px'}}>생년월일시와 고민을 넣고, 카드 세 장을 뽑아 통합 리딩을 받아보세요</p>

            <div style={{marginBottom:'20px'}}>
              <label style={S.label}>이름</label>
              <input type="text" placeholder="홍길동" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} style={S.input}/>
            </div>

            <div style={{marginBottom:'20px'}}>
              <label style={S.label}>양력 / 음력</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}}>
                {['양력','음력'].map(c=>(
                  <button key={c} onClick={()=>setForm({...form,calendar:c})} style={S.selectBtn(form.calendar===c)}>{c}</button>
                ))}
              </div>
            </div>

            <div style={{marginBottom:'20px'}}>
              <label style={S.label}>생년월일</label>
              <div style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr',gap:'8px'}}>
                {[['year','년','1995'],['month','월','07'],['day','일','21']].map(([k,l,p])=>(
                  <div key={k} style={{position:'relative'}}>
                    <input type="number" placeholder={p} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} style={S.input}/>
                    <span style={{position:'absolute',right:'12px',top:'50%',transform:'translateY(-50%)',fontSize:'12px',color:'rgba(232,200,126,0.3)'}}>{l}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{marginBottom:'20px'}}>
              <label style={S.label}>태어난 시간</label>
              <div style={{position:'relative'}}>
                <select value={form.hour} onChange={e=>setForm({...form,hour:e.target.value})} style={S.select}>
                  <option value="" style={{background:'#0B0A1F'}}>시간을 선택하세요</option>
                  {HOURS.map(h=>(
                    <option key={h.value} value={h.value} style={{background:'#0B0A1F',color:'#EDE9F2'}}>
                      {h.label} · {h.desc}
                    </option>
                  ))}
                </select>
                <span style={{position:'absolute',right:'14px',top:'50%',transform:'translateY(-50%)',color:'rgba(232,200,126,0.4)',pointerEvents:'none',fontSize:'12px'}}>▼</span>
              </div>
            </div>

            <div style={{marginBottom:'36px'}}>
              <label style={S.label}>성별</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}}>
                {['남','여'].map(g=>(
                  <button key={g} onClick={()=>setForm({...form,gender:g})} style={{...S.selectBtn(form.gender===g),padding:'13px'}}>{g}자</button>
                ))}
              </div>
            </div>

            <div style={{marginBottom:'36px'}}>
              <label style={S.label}>지금 가장 궁금한 것 (선택)</label>
              <textarea value={form.worry} maxLength={100} rows={3} onChange={e=>setForm({...form,worry:e.target.value})} placeholder="예) 지금 하는 일을 더 키워도 될까요? / 그 사람과 다시 이어질까요?" style={{...S.input,resize:'none',lineHeight:'1.6'}} />
              <div style={{textAlign:'right',fontSize:'11px',color:'rgba(237,233,242,0.3)',marginTop:'4px'}}>{(form.worry || '').length}/100</div>
            </div>

            {error && <p style={{color:'#ff6b6b',fontSize:'13px',marginBottom:'16px',padding:'10px 14px',background:'rgba(255,107,107,0.08)',borderRadius:'4px'}}>⚠️ {error}</p>}

            <button onClick={goToCards} style={{width:'100%',background:'linear-gradient(135deg,rgba(232,200,126,0.15),rgba(155,109,214,0.15))',color:'#E8C87E',padding:'16px',border:'1px solid rgba(196,154,232,0.4)',borderRadius:'2px',fontSize:'14px',fontWeight:'500',cursor:'pointer',letterSpacing:'2px',fontFamily:'inherit'}}>
              카드 뽑으러 가기 →
            </button>
          </div>
        </div>
      )}

      {step === 'pick' && (
        <div style={{minHeight:'100vh',background:'#0B0A1F'}}>
          <div style={{maxWidth:'480px',margin:'0 auto',padding:'32px 20px 80px'}}>
            <div style={{textAlign:'center',marginBottom:'24px'}}>
              <h2 style={{fontFamily:"'Cormorant Garamond', serif",fontSize:'20px',color:'#c49ae8',marginBottom:'8px'}}>직감이 가는 카드 세 장을 차례로 고르세요</h2>
              <p style={{fontSize:'13px',color:'rgba(237,233,242,0.35)'}}>첫 장은 과거, 둘째 장은 현재, 셋째 장은 미래예요</p>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'10px',marginBottom:'22px'}}>
              {POSITIONS.map((pos, i) => (
                <div key={pos} style={{textAlign:'center',padding:'10px 4px',border:`1px solid ${picked[i] ? 'rgba(232,200,126,0.6)' : 'rgba(232,200,126,0.15)'}`,borderRadius:'6px',background: picked[i] ? 'rgba(232,200,126,0.08)' : 'transparent'}}>
                  <div style={{fontSize:'11px',color:'rgba(232,200,126,0.6)',letterSpacing:'2px'}}>{pos}</div>
                  <div style={{fontSize:'13px',color: picked[i] ? '#E8C87E' : 'rgba(237,233,242,0.3)',marginTop:'4px',fontWeight:'600'}}>{picked[i] ? '선택 완료' : (i === picked.length ? '고르는 중' : '·')}</div>
                </div>
              ))}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'10px'}}>
              {deck.slice(0, 16).map((card, idx) => (
                <div key={idx} onClick={() => pickCard(card, idx)} className="cb-pick" style={{opacity: picked.some(p => p.deckIdx === idx) ? 0.2 : 1, pointerEvents: picked.some(p => p.deckIdx === idx) ? 'none' : 'auto'}}>
                  <CardBack idx={idx} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 'result' && (
        <div style={{minHeight:'100vh',background:'#0B0A1F'}}>
          <div style={{maxWidth:'600px',margin:'0 auto',padding:'32px 20px 80px'}}>
            {picked.length > 0 && (
              <div style={{display:'flex',justifyContent:'center',gap:'12px',marginBottom:'24px'}}>
                {picked.map(c => (
                  <div key={c.position + c.name} style={{textAlign:'center',width:'31%',maxWidth:'120px'}}>
                    <div style={{fontSize:'11px',color:'rgba(232,200,126,0.6)',letterSpacing:'2px',marginBottom:'6px'}}>{c.position}</div>
                    <img src={c.img} alt={c.name} style={{width:'100%',aspectRatio:'2/3',objectFit:'cover',borderRadius:'8px',border:'1px solid rgba(232,200,126,0.3)',boxShadow:'0 10px 30px rgba(0,0,0,0.5)',transform:c.reversed?'rotate(180deg)':'none',marginBottom:'8px'}} />
                    <div style={{fontSize:'13px',color:'#c49ae8',fontWeight:'700'}}>{c.name}{c.reversed?' (역)':''}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{background:'rgba(232,200,126,0.05)',border:'1px solid rgba(232,200,126,0.15)',borderRadius:'4px',padding:'20px',marginBottom:'20px'}}>
              <h2 style={{fontFamily:"'Cormorant Garamond', serif",fontSize:'18px',color:'#E8C87E',marginBottom:'4px'}}>{form.name}님의 사주+타로 통합분석</h2>
              <p style={{color:'rgba(237,233,242,0.4)',fontSize:'13px'}}>{form.year}년 {form.month}월 {form.day}일생</p>
            </div>

            {(loading || restoring) ? (
              <div style={{textAlign:'center',padding:'60px 0'}}>
                <div style={{fontSize:'44px',marginBottom:'20px'}}>✦</div>
                <p style={{fontSize:'15px',color:'rgba(232,200,126,0.6)'}}>{restoring ? '결제를 확인하고 있어요...' : LOADING_MESSAGES[loadingMsgIdx]}</p>
              </div>
            ) : locked ? (
              <>
                <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(232,200,126,0.1)',borderRadius:'4px',padding:'24px',marginBottom:'4px',lineHeight:'1.9',fontSize:'15px',whiteSpace:'pre-wrap',color:'#EDE9F2'}}>
                  {preview}
                </div>
                <div style={{position:'relative',background:'linear-gradient(180deg,rgba(11,10,31,0) 0%,rgba(11,10,31,0.97) 60%)',height:'80px',marginTop:'-80px',marginBottom:'8px',pointerEvents:'none'}} />

                <div style={{background:'rgba(196,154,232,0.06)',border:'1px solid rgba(196,154,232,0.35)',borderRadius:'6px',padding:'24px',marginBottom:'20px',textAlign:'center'}}>
                  <div style={{fontFamily:"'Cormorant Garamond', serif",fontSize:'17px',color:'#c49ae8',marginBottom:'6px'}}>고민에 대한 답부터 재물·연애·앞으로의 흐름까지</div>
                  <div style={{fontSize:'12px',color:'rgba(237,233,242,0.4)',marginBottom:'18px'}}>나머지 내용은 결제 후 바로 확인하실 수 있어요</div>

                  <input
                    type="tel"
                    value={phone}
                    onChange={e=>setPhone(e.target.value)}
                    placeholder="결제 알림 받을 휴대폰번호 (- 없이 숫자만)"
                    style={{...S.input,marginBottom:'10px',textAlign:'center'}}
                  />
                  {payError && <p style={{color:'#ff6b6b',fontSize:'12px',marginBottom:'10px'}}>{payError}</p>}
                  <button onClick={startPayment} disabled={paying} style={{width:'100%',background:'linear-gradient(135deg,#8b2e00,#5a2a8b)',color:'#E8C87E',padding:'16px',border:'1.5px solid #c49ae8',borderRadius:'4px',fontSize:'15px',fontWeight:'700',cursor:paying?'default':'pointer',opacity:paying?0.6:1,fontFamily:'inherit'}}>
                    {paying ? '결제창 여는 중...' : `₩${PRICE.toLocaleString()} 결제하고 전체 보기`}
                  </button>
                </div>

                <a href="/" style={{display:'block',textAlign:'center',background:'none',color:'rgba(237,233,242,0.4)',padding:'14px',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'4px',fontSize:'14px',textDecoration:'none'}}>
                  처음으로
                </a>
              </>
            ) : (
              <>
                <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(232,200,126,0.1)',borderRadius:'4px',padding:'24px',marginBottom:'20px',lineHeight:'1.9',fontSize:'15px',whiteSpace:'pre-wrap',color:'#EDE9F2'}}>
                  {result}
                </div>

                <div style={{display:'flex',gap:'10px'}}>
                  <button onClick={()=>{setStep('input');setResult('');setPreview('');setLocked(false);setOrderId(null);setPicked([]);router.replace('/tonghap');}} style={{flex:1,background:'rgba(232,200,126,0.1)',color:'#E8C87E',padding:'14px',border:'1px solid rgba(232,200,126,0.3)',borderRadius:'4px',fontSize:'14px',cursor:'pointer'}}>
                    다시 보기
                  </button>
                  <a href="/" style={{flex:1,textAlign:'center',background:'none',color:'rgba(237,233,242,0.4)',padding:'14px',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'4px',fontSize:'14px',textDecoration:'none'}}>
                    처음으로
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
