import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import PageHero from '../lib/PageHero';
import { StoryIntro } from '../lib/Cinema';
import YearCard from '../lib/YearCard';
import { keepReading, takeReading } from '../lib/keepReading';
import { LOVE_STATUS, FOCUS, WORRY_MAX, needsCare } from '../lib/sinnyeonAsk';

// 2027 인트로 영상: 준비되면 경로를 넣는다 (없으면 그림 + 다가가는 효과)
const Y2027_VIDEO = '/vid/y2027_intro.mp4';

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

const YEAR_INFO = {
  '2026': { label: '2026 병오년(丙午年)', ganji: '병오년(丙午年)', emoji: '🐎', badge: '올해' },
  '2027': { label: '2027 정미년(丁未年)', ganji: '정미년(丁未年)', emoji: '🐐', badge: '내년' },
};

function getLoadingMessages(year) {
  if (year === '2027') return ['정미년의 문을 여는 중이에요...', '열두 달의 기운을 펼치는 중이에요...', '당신의 전환점을 찾는 중이에요...'];
  return [
    `천기소녀가 ${year}년의 기운을 읽고 있어요...`,
    `${YEAR_INFO[year].ganji} 세운과 사주를 맞춰보는 중이에요...`,
    '거의 다 왔어요, 조금만 기다려주세요...',
  ];
}

const PRICES = { '2027': 7900, '2026': 4900 };

// 풀이 분량을 A4 장수로 바꾼다 (11pt·여백 2cm로 뽑아 재 보니 한 장에 1,500자쯤). 부풀리지 않게 내림한다
const a4Pages = (chars) => Math.max(1, Math.floor(chars / 1500));

function makeOrderId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'ord-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

export default function Sinnyeon() {
  const router = useRouter();
  const [step, setStep] = useState('input');
  const [forecastYear, setForecastYear] = useState('2027');
  const [form, setForm] = useState({ name: '', year: '', month: '', day: '', hour: '', gender: '', calendar: '양력' });
  const [ask, setAsk] = useState({ love: '', focus: [], worry: '' });
  const [card, setCard] = useState(null);
  const [toc, setToc] = useState([]);
  const [chars, setChars] = useState(0);
  const [writing, setWriting] = useState(false); // 앞부분은 보여주고 나머지를 뒤에서 쓰는 중
  const [doneCount, setDoneCount] = useState(0);
  const [result, setResult] = useState('');
  const [preview, setPreview] = useState('');
  const [locked, setLocked] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState('');
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [phone, setPhone] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [introDone, setIntroDone] = useState(false);
  const [cameBack, setCameBack] = useState(false); // 로그인하고 돌아와 읽던 풀이를 이어서 보는 중
  const payBox = useRef(null);

  useEffect(() => {
    if (!loading) { setLoadingMsgIdx(0); return; }
    const timer = setInterval(() => {
      setLoadingMsgIdx(i => Math.min(i + 1, getLoadingMessages(forecastYear).length - 1));
    }, 3000);
    return () => clearInterval(timer);
  }, [loading, forecastYear]);

  // 메인 메뉴에서 "올해 운세(2026)" / "신년운세(2027)" 중 무엇을 눌렀는지로 연도 고정
  useEffect(() => {
    if (!router.isReady) return;
    const y = router.query.year;
    if (y === '2026' || y === '2027') setForecastYear(y);
    // 결제에서 돌아왔거나, 다른 결과에서 생년월일을 들고 왔거나, 2026이면 인트로 없이 바로 입력
    if (router.query.orderId || router.query.by || y === '2026') setIntroDone(true);
    // 결제하려고 로그인하고 돌아왔으면 읽던 풀이를 그대로 다시 펼친다
    if (!router.query.orderId) {
      const kept = takeReading('sinnyeon' + (y === '2026' ? '2026' : '2027'));
      if (kept) {
        setIntroDone(true); setForm(kept.form); setAsk(kept.ask); setToc(kept.toc); setChars(kept.chars);
        setPreview(kept.preview); setOrderId(kept.orderId); setPhone(kept.phone);
        setLocked(true); setStep('result'); setCameBack(true);
        return;
      }
    }
    // 다른 결과 화면에서 넘어오면 생년월일을 미리 채운다 (by·bm·bd = 태어난 해·달·날)
    const q = router.query;
    if (q.by && q.bm && q.bd) setForm(f => ({ ...f, name: q.name || f.name, year: q.by, month: q.bm, day: q.bd, hour: q.hour || f.hour, gender: q.gender || f.gender, calendar: q.calendar || f.calendar }));
  }, [router.isReady, router.query.year]);

  // 결제창에서 돌아왔을 때 (returnurl에 orderId가 붙어서 돌아옴) 결제 확인 폴링
  useEffect(() => {
    if (!router.isReady) return;
    const oid = router.query.orderId;
    if (!oid) return;
    setOrderId(oid);
    setStep('result');
    setRestoring(true);
    pollReveal(oid, 0);
  }, [router.isReady]);

  // 돌아온 사람에게는 결제 칸부터 보여준다
  useEffect(() => {
    if (cameBack && payBox.current) payBox.current.scrollIntoView({ block: 'center' });
  }, [cameBack]);

  const pollReveal = async (oid, attempt) => {
    try {
      const res = await fetch('/api/payapp/reveal?orderId=' + encodeURIComponent(oid));
      if (res.status === 200) {
        const data = await res.json();
        if (data.paid && data.stash) {
          setResult(data.stash.full || '');
          setLocked(false);
          if (data.stash.meta) {
            const { forecastYear: fy, card: savedCard, ...rest } = data.stash.meta;
            setCard(savedCard || null);
            setForm(f => ({ ...f, ...rest }));
            if (fy) setForecastYear(fy);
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

  const handleSubmit = async () => {
    if (!form.name || !form.year || !form.month || !form.day || !form.gender || !form.hour) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    setError(''); setLoading(true); setStep('result');
    window.scrollTo(0, 0); // 입력칸 맨 아래에서 눌렀으니 풀이는 처음부터 보이게 올린다
    const oid = makeOrderId();
    setOrderId(oid);
    try {
      const res = await fetch('/api/saju', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'sinnyeon', ...form, ...ask, forecastYear, orderId: oid, stream: true })
      });

      // 쓰는 대로 받아서 바로 보여준다 (한 줄에 JSON 하나)
      if (res.ok && res.body && (res.headers.get('content-type') || '').includes('ndjson')) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '', text = '', finished = false;
        const handle = (o) => {
          if (o.t === 'start') { setToc(o.toc); setLocked(true); setWriting(true); setDoneCount(0); setChars(0); setPreview(''); }
          else if (o.t === 'text') { text += o.v; setPreview(text); setLoading(false); }
          else if (o.t === 'preview') { setPreview(o.v); setLoading(false); }
          else if (o.t === 'progress') setDoneCount(o.n);
          else if (o.t === 'done') { finished = true; setChars(o.chars); setWriting(false); setLoading(false); }
          else if (o.t === 'error') { throw new Error(o.message); }
        };
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop();
          lines.filter(Boolean).forEach(l => handle(JSON.parse(l)));
        }
        if (!finished) throw new Error('stream ended early');
        return;
      }

      const data = await res.json();
      setCard(data.card || null);
      setToc(data.toc || []); setChars(data.chars || 0);
      if (data.locked) {
        setPreview(data.preview || '');
        setLocked(true);
      } else {
        setResult(data.full || data.preview || '분석 결과를 불러올 수 없습니다.');
        setLocked(false);
      }
      setLoading(false);
    } catch {
      setLocked(false); setWriting(false);
      setResult('풀이를 다 쓰지 못했어요. 아래 "다시 보기"를 눌러 한 번 더 해 주세요. 결제는 되지 않았어요.');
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
          goodname: `${forecastYear} 신년운세 전체보기`,
          price: PRICES[forecastYear],
          recvphone: phoneDigits,
          returnPath: `/sinnyeon?orderId=${orderId}`,
        })
      });
      const data = await res.json();
      if (res.status === 401 && data.needLogin) {
        keepReading('sinnyeon' + forecastYear, { form, ask, toc, chars, preview, orderId, phone });
        window.location.href = '/login?callbackUrl=' + encodeURIComponent(`/sinnyeon?year=${forecastYear}`);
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
        <title>{forecastYear} 신년운세 — 천기소녀</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600;700&family=Noto+Serif+KR:wght@300;400;700&family=Noto+Sans+KR:wght@300;400;500&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #0B0A1F; color: #EDE9F2; font-family: 'Noto Sans KR', sans-serif; }
          input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
          select option { background: #0B0A1F; color: #EDE9F2; }
        `}</style>
      </Head>

      <div style={{position:'sticky',top:0,zIndex:100,background:'rgba(11,10,31,0.95)',backdropFilter:'blur(12px)',borderBottom:'1px solid rgba(232,200,126,0.1)',padding:'16px 24px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <a href="/" style={{display:'flex',alignItems:'center',gap:'10px',textDecoration:'none'}}>
          <img src="/logo_symbol.png" alt="천기소녀" style={{width:'26px',height:'26px',objectFit:'contain'}} />
          <div style={{fontFamily:"'Cormorant Garamond', 'Noto Serif KR', serif",fontSize:'17px',color:'#E8C87E',fontWeight:'600',letterSpacing:'2px'}}>천기소녀</div>
        </a>
        <div style={{fontSize:'12px',color:'rgba(232,200,126,0.5)',letterSpacing:'1px'}}>{YEAR_INFO[forecastYear].emoji} 신년운세</div>
      </div>

      {step === 'input' && !introDone && router.isReady && forecastYear === '2027' && (
        <StoryIntro
          video={Y2027_VIDEO}
          poster="/vid/y2027_intro.jpg"
          kicker="2027 정미년 신년운세"
          lines={['2027년, 당신의 인생이', '한 번 <em>꺾이는 달</em>이 있어요']}
          cta="천기소녀에게 2027년 보기"
          scenes={[
            { img: '/vid/scene_path.jpg', lines: ['붉은 양의 해, 정미년.', '불의 기운이 땅 위로 올라와요.'] },
            { img: '/hero_girl.webp', lines: ['누군가에겐 돈이 들어오는 해,', '누군가에겐 사람이 바뀌는 해.'] },
            { img: '/svc3/y2027.webp', lines: ['당신의 열두 달은 어떨까요?', '천기소녀가 두루마리를 펼쳐 볼게요.'] },
          ]}
          onDone={() => { setIntroDone(true); window.scrollTo(0, 0); }}
        />
      )}

      {step === 'input' && (introDone || forecastYear !== '2027') && (
        <div style={{minHeight:'100vh',background:'#0B0A1F'}}>
          <div style={{maxWidth:'480px',margin:'0 auto',padding:'24px 20px 80px'}}>
            <PageHero img={forecastYear === '2027' ? 'y2027' : 'y2026'} alt={`${YEAR_INFO[forecastYear].label} 신년운세`} />
            <div style={{fontSize:'10px',letterSpacing:'4px',color:'rgba(232,200,126,0.4)',marginBottom:'12px'}}>{YEAR_INFO[forecastYear].label}</div>
            <h2 style={{fontFamily:"'Noto Serif KR', serif",fontSize:'30px',fontWeight:'700',marginBottom:'8px',color:'#E8C87E',letterSpacing:'-0.5px',lineHeight:'1.35',wordBreak:'keep-all'}}>{forecastYear === '2027' ? <>2027년,<br/>돈 들어오는 달은<br/>따로 있어요</> : <>올해 유독 힘들었다면<br/>이유가 있어요</>}</h2>
            <p style={{fontSize:'13px',color:'rgba(237,233,242,0.6)',marginBottom:'16px'}}>{forecastYear === '2027' ? '그 달이 언제인지, 조심할 달은 언제인지 내 사주로 짚어 드려요' : '내 사주로 본 2026년, 달마다 풀어 드려요'}</p>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'8px',marginBottom:'32px'}}>
              {[['14가지','돈·일·연애·건강'],['12개월','달마다 할 일'],['저장용 한 장','돈 들어오는 달']].map(([t,d])=>(
                <div key={t} style={{border:'1px solid rgba(232,200,126,0.25)',borderRadius:'8px',padding:'12px 4px',textAlign:'center',background:'rgba(232,200,126,0.05)'}}>
                  <div style={{fontSize:'14px',fontWeight:'500',color:'#E8C87E'}}>{t}</div>
                  <div style={{fontSize:'11px',color:'rgba(237,233,242,0.6)',marginTop:'3px'}}>{d}</div>
                </div>
              ))}
            </div>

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

            <div style={{borderTop:'1px solid rgba(232,200,126,0.15)',paddingTop:'24px',marginBottom:'28px'}}>
              <div style={{fontSize:'16px',fontWeight:'500',color:'#E8C87E',marginBottom:'4px'}}>조금만 더 알려 주세요</div>
              <p style={{fontSize:'12px',color:'rgba(237,233,242,0.55)',marginBottom:'20px'}}>안 골라도 볼 수 있어요. 알려 주면 내 상황에 맞춰 풀어 드려요.</p>

              <div role="group" aria-label="지금 연애 상태" style={{marginBottom:'20px'}}>
                <div style={{fontSize:'13px',color:'rgba(237,233,242,0.85)',marginBottom:'8px'}}>지금 연애 상태는?</div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:'6px'}}>
                  {LOVE_STATUS.map(v=>(
                    <button key={v} type="button" aria-pressed={ask.love===v} onClick={()=>setAsk(a=>({...a,love:a.love===v?'':v}))} style={{...S.selectBtn(ask.love===v),padding:'12px 2px',whiteSpace:'nowrap'}}>{v}</button>
                  ))}
                </div>
              </div>

              <div role="group" aria-label="가장 궁금한 것" style={{marginBottom:'20px'}}>
                <div style={{fontSize:'13px',color:'rgba(237,233,242,0.85)',marginBottom:'8px'}}>{forecastYear}년에 제일 궁금한 건? <span style={{color:'rgba(237,233,242,0.5)'}}>2개까지</span></div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:'6px'}}>
                  {FOCUS.map(v=>{ const on=ask.focus.includes(v); const full=!on&&ask.focus.length>=2; return (
                    <button key={v} type="button" aria-pressed={on} disabled={full} onClick={()=>setAsk(a=>({...a,focus:on?a.focus.filter(f=>f!==v):[...a.focus,v]}))} style={{...S.selectBtn(on),padding:'12px 2px',opacity:full?0.45:1}}>{v}</button>
                  );})}
                </div>
              </div>

              <label htmlFor="worry" style={{display:'block',fontSize:'13px',color:'rgba(237,233,242,0.85)',marginBottom:'8px'}}>요즘 고민 한 줄 <span style={{color:'rgba(237,233,242,0.5)'}}>안 써도 돼요</span></label>
              <textarea id="worry" rows={2} maxLength={WORRY_MAX} value={ask.worry} onChange={e=>setAsk({...ask,worry:e.target.value})} placeholder="예: 이직할지 말지 고민이에요" style={{...S.input,resize:'none',lineHeight:'1.6',display:'block'}}/>
              <div style={{textAlign:'right',fontSize:'11px',color:'rgba(237,233,242,0.45)',marginTop:'4px'}}>{ask.worry.length}/{WORRY_MAX}</div>
            </div>

            {error && <p style={{color:'#ff6b6b',fontSize:'13px',marginBottom:'16px',padding:'10px 14px',background:'rgba(255,107,107,0.08)',borderRadius:'4px'}}>⚠️ {error}</p>}

            <button onClick={handleSubmit} style={{width:'100%',background:'rgba(232,200,126,0.1)',color:'#E8C87E',padding:'16px',border:'1px solid rgba(232,200,126,0.4)',borderRadius:'2px',fontSize:'14px',fontWeight:'500',cursor:'pointer',letterSpacing:'2px',fontFamily:'inherit'}}>
              {forecastYear} 신년운세 보기 →
            </button>
          </div>
        </div>
      )}

      {step === 'result' && (
        <div style={{minHeight:'100vh',background:'#0B0A1F'}}>
          <div style={{maxWidth:'600px',margin:'0 auto',padding:'32px 20px 80px'}}>
            <div style={{background:'rgba(232,200,126,0.05)',border:'1px solid rgba(232,200,126,0.15)',borderRadius:'4px',padding:'20px',marginBottom:'20px'}}>
              <h2 style={{fontFamily:"'Cormorant Garamond', serif",fontSize:'20px',color:'#E8C87E',marginBottom:'4px'}}>{form.name || '의뢰인'}님의 {forecastYear} 신년운세</h2>
              <p style={{color:'rgba(237,233,242,0.4)',fontSize:'13px'}}>{YEAR_INFO[forecastYear].ganji} · {form.year}년 {form.month}월 {form.day}일생</p>
            </div>

            {needsCare(ask.worry) && (
              <div style={{background:'rgba(240,160,168,0.1)',border:'1px solid rgba(240,160,168,0.45)',borderRadius:'8px',padding:'18px',marginBottom:'20px',fontSize:'14px',lineHeight:'1.8'}}>
                적어 준 글을 읽고 걱정이 됐어요. 지금 많이 힘들다면 혼자 견디지 말고 꼭 누군가와 이야기해 주세요.<br/>
                <a href="tel:109" style={{color:'#F0A0A8',fontWeight:'700'}}>자살예방상담전화 109</a>는 24시간 받아요.
              </div>
            )}

            {(loading || restoring) ? (
              <div style={{textAlign:'center',padding:'60px 0'}}>
                <div style={{fontSize:'44px',marginBottom:'20px'}}>{YEAR_INFO[forecastYear].emoji}</div>
                <p style={{fontSize:'15px',color:'rgba(232,200,126,0.6)'}}>{restoring ? '결제를 확인하고 있어요...' : getLoadingMessages(forecastYear)[loadingMsgIdx]}</p>
              </div>
            ) : locked ? (
              <>
                <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(232,200,126,0.1)',borderRadius:'4px',padding:'24px',marginBottom:'4px',lineHeight:'1.9',fontSize:'15px',whiteSpace:'pre-wrap',color:'#EDE9F2'}}>
                  {preview}
                </div>
                <div style={{position:'relative',background:'linear-gradient(180deg,rgba(11,10,31,0) 0%,rgba(11,10,31,0.97) 60%)',height:'80px',marginTop:'-80px',marginBottom:'8px',pointerEvents:'none'}} />

                <div style={{background:'rgba(232,200,126,0.06)',border:'1px solid rgba(232,200,126,0.3)',borderRadius:'6px',padding:'24px',marginBottom:'20px',textAlign:'center'}}>
                  <div style={{fontFamily:"'Noto Serif KR', serif",fontSize:'20px',fontWeight:'700',lineHeight:'1.45',wordBreak:'keep-all',color:'#E8C87E',marginBottom:'6px'}}>{forecastYear === '2027' ? <>돈 들어오는 달,<br/>언제인지 열어 볼까요?</> : '1월부터 12월까지, 달마다 풀어 드려요'}</div>
                  <div style={{fontSize:'12px',color:'rgba(237,233,242,0.6)',marginBottom:'18px'}}>결제하면 나머지 {toc.length > 2 ? toc.length - 2 : 12}가지 풀이를 바로 볼 수 있어요</div>

                  {toc.length > 2 && (
                    <div style={{background:'rgba(11,10,31,0.5)',border:'1px solid rgba(232,200,126,0.25)',borderRadius:'10px',padding:'16px 14px',marginBottom:'12px',textAlign:'left'}}>
                      <div style={{textAlign:'center',fontSize:'15px',color:'#E8C87E',fontWeight:'500'}}>{writing ? `${form.name || '의뢰인'}님 풀이를 쓰고 있어요` : `${form.name || '의뢰인'}님 풀이, A4 약 ${a4Pages(chars)}장`}</div>
                      <div style={{textAlign:'center',fontSize:'12px',color:'rgba(237,233,242,0.6)',margin:'2px 0 14px'}}>{writing ? `${toc.length}가지 중 ${doneCount}가지 완성` : `총 ${chars.toLocaleString()}자 · ${toc.length}가지 항목`}</div>
                      {writing && (
                        <div role="progressbar" aria-valuemin={0} aria-valuemax={toc.length} aria-valuenow={doneCount} style={{height:'6px',borderRadius:'3px',background:'rgba(232,200,126,0.15)',overflow:'hidden',margin:'-4px 0 14px'}}>
                          <div style={{height:'100%',width:`${Math.max(4, doneCount/toc.length*100)}%`,background:'#E8C87E',borderRadius:'3px',transition:'width .6s ease'}} />
                        </div>
                      )}
                      <ol style={{listStyle:'none',display:'grid',gap:'9px'}}>
                        {toc.map((t,i)=>(
                          <li key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px',fontSize:'13px',lineHeight:'1.4',color:i<2?'rgba(237,233,242,0.5)':'#EDE9F2'}}>
                            <span>{t}</span>
                            <span style={{flexShrink:0,fontSize:'11px',color:i<2?'rgba(237,233,242,0.5)':'#E8C87E'}}>{i<2?'위에서 봤어요':'결제 후'}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div style={{background:'rgba(11,10,31,0.5)',border:'1px solid rgba(232,200,126,0.25)',borderRadius:'10px',padding:'16px 12px',marginBottom:'18px'}}>
                    <div style={{fontSize:'14px',color:'#E8C87E',fontWeight:'500',marginBottom:'12px'}}>저장해 두고 보는 {forecastYear}년 한 장도 드려요</div>
                    <div style={{border:'1px solid #E8C87E',borderRadius:'8px',background:'rgba(232,200,126,0.12)',padding:'10px',marginBottom:'12px',fontSize:'14px',color:'#E8C87E',fontWeight:'500'}}>돈 들어오는 달 <b>?월 · ?월</b></div>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
                      {[['좋은 달 3개','#E8C87E'],['조심할 달 3개','#F0A0A8']].map(([t,c])=>(
                        <div key={t}>
                          <div style={{fontSize:'12px',color:c,marginBottom:'6px'}}>{t}</div>
                          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'4px'}}>{[0,1,2].map(i=><div key={i} style={{border:`1px solid ${c}66`,borderRadius:'6px',padding:'8px 0',fontSize:'13px',color:c}}>?월</div>)}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {cameBack && <p ref={payBox} style={{color:'#E8C87E',fontSize:'13px',marginBottom:'10px'}}>읽던 풀이 그대로 있어요. 이어서 결제하면 돼요.</p>}
                  <input
                    type="tel"
                    value={phone}
                    onChange={e=>setPhone(e.target.value)}
                    placeholder="결제 알림 받을 휴대폰번호 (- 없이 숫자만)"
                    style={{...S.input,marginBottom:'10px',textAlign:'center'}}
                  />
                  {payError && <p style={{color:'#ff6b6b',fontSize:'12px',marginBottom:'10px'}}>{payError}</p>}
                  <button onClick={startPayment} disabled={paying || writing} style={{width:'100%',background:'#8b2e00',color:'#E8C87E',padding:'16px',border:'1.5px solid #c4712a',borderRadius:'4px',fontSize:'15px',fontWeight:'700',cursor:paying||writing?'default':'pointer',opacity:paying||writing?0.6:1,fontFamily:'inherit'}}>
                    {paying ? '결제창 여는 중...' : writing ? '나머지 풀이를 쓰는 중이에요' : `₩${PRICES[forecastYear].toLocaleString()} 결제하고 전체 보기`}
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

                <YearCard card={card} name={form.name} />

                <div style={{display:'flex',gap:'10px'}}>
                  <button onClick={()=>{setStep('input');setResult('');setPreview('');setLocked(false);setOrderId(null);setCard(null);setCameBack(false);router.replace('/sinnyeon');}} style={{flex:1,background:'rgba(232,200,126,0.1)',color:'#E8C87E',padding:'14px',border:'1px solid rgba(232,200,126,0.3)',borderRadius:'4px',fontSize:'14px',cursor:'pointer'}}>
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
