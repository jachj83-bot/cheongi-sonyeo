import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { CardBack, CARD_BACK_CSS } from '../lib/CardBack';

const TAROT_CARDS = [
  { id: 0, name: '바보', nameEn: 'The Fool', emoji: '🌟', img: '/cheongi_tarot_00_fool.jpg' },
  { id: 1, name: '마법사', nameEn: 'The Magician', emoji: '🔮', img: '/cheongi_tarot_01_magician.jpg' },
  { id: 2, name: '여사제', nameEn: 'The High Priestess', emoji: '🌙', img: '/cheongi_tarot_02_high_priestess.jpg' },
  { id: 3, name: '여황제', nameEn: 'The Empress', emoji: '🌸', img: '/cheongi_tarot_03_empress.jpg' },
  { id: 4, name: '황제', nameEn: 'The Emperor', emoji: '👑', img: '/cheongi_tarot_04_emperor.jpg' },
  { id: 5, name: '교황', nameEn: 'The Hierophant', emoji: '✨', img: '/cheongi_tarot_05_hierophant.jpg' },
  { id: 6, name: '연인', nameEn: 'The Lovers', emoji: '💑', img: '/cheongi_tarot_06_lovers.jpg' },
  { id: 7, name: '전차', nameEn: 'The Chariot', emoji: '⚡', img: '/cheongi_tarot_07_chariot.jpg' },
  { id: 8, name: '힘', nameEn: 'Strength', emoji: '🦁', img: '/cheongi_tarot_08_strength.jpg' },
  { id: 9, name: '은둔자', nameEn: 'The Hermit', emoji: '🕯️', img: '/cheongi_tarot_09_hermit.jpg' },
  { id: 10, name: '운명의 수레바퀴', nameEn: 'Wheel of Fortune', emoji: '🎡', img: '/cheongi_tarot_10_wheel.jpg' },
  { id: 11, name: '정의', nameEn: 'Justice', emoji: '⚖️', img: '/cheongi_tarot_11_justice.jpg' },
  { id: 12, name: '매달린 사람', nameEn: 'The Hanged Man', emoji: '🌿', img: '/cheongi_tarot_12_hanged_man.jpg' },
  { id: 13, name: '죽음', nameEn: 'Death', emoji: '🦋', img: '/cheongi_tarot_13_death.jpg' },
  { id: 14, name: '절제', nameEn: 'Temperance', emoji: '🌊', img: '/cheongi_tarot_14_temperance.jpg' },
  { id: 15, name: '악마', nameEn: 'The Devil', emoji: '🔥', img: '/cheongi_tarot_15_devil.jpg' },
  { id: 16, name: '탑', nameEn: 'The Tower', emoji: '⛈️', img: '/cheongi_tarot_16_tower.jpg' },
  { id: 17, name: '별', nameEn: 'The Star', emoji: '⭐', img: '/cheongi_tarot_17_star.jpg' },
  { id: 18, name: '달', nameEn: 'The Moon', emoji: '🌕', img: '/cheongi_tarot_18_moon.jpg' },
  { id: 19, name: '태양', nameEn: 'The Sun', emoji: '☀️', img: '/cheongi_tarot_19_sun.jpg' },
  { id: 20, name: '심판', nameEn: 'Judgement', emoji: '🎺', img: '/cheongi_tarot_20_judgement.jpg' },
  { id: 21, name: '세계', nameEn: 'The World', emoji: '🌍', img: '/cheongi_tarot_21_world.jpg' },
];

const CATEGORIES = [
  { id: 'daily', img: 'tarot', label: '오늘의 운세', desc: '지금 이 순간 나에게 필요한 메시지', price: '무료', count: 1, positions: ['현재'] },
  { id: 'love', img: 'love', label: '연애 타로', desc: '그 사람의 마음과 우리의 앞날', price: '무료', count: 3, positions: ['그 사람의 마음', '나의 마음', '우리의 앞날'] },
  { id: 'wealth', img: 'wealth', label: '재물 타로', desc: '지금 흐름과 다가올 재물운', price: '무료', count: 3, positions: ['현재 재물 상황', '다가올 기회', '조언'] },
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
  '카드의 메시지를 읽고 있어요...',
  '카드에 담긴 상징을 풀어내는 중이에요...',
  '거의 다 왔어요, 조금만 기다려주세요...',
];

export default function Tarot() {
  const router = useRouter();
  const [step, setStep] = useState('intro');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [cards, setCards] = useState([]);
  const [picked, setPicked] = useState([]);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  useEffect(() => {
    if (!router.isReady) return;
    const cat = router.query.cat;
    const found = CATEGORIES.find(c => c.id === cat);
    if (found) setCategory(found);
  }, [router.isReady, router.query.cat]);

  useEffect(() => {
    if (!loading) { setLoadingMsgIdx(0); return; }
    const timer = setInterval(() => {
      setLoadingMsgIdx(i => Math.min(i + 1, LOADING_MESSAGES.length - 1));
    }, 3000);
    return () => clearInterval(timer);
  }, [loading]);

  const startReading = (cat) => {
    const target = cat || category;
    const shuffled = shuffle(TAROT_CARDS).map(c => ({ ...c, reversed: Math.random() > 0.7 }));
    setCategory(target);
    setCards(shuffled);
    setPicked([]);
    setResult('');
    setStep('pick');
  };

  const pickCard = async (card) => {
    if (picked.find(p => p.id === card.id)) return;
    if (picked.length >= category.count) return;

    const newPicked = [...picked, card];
    setPicked(newPicked);

    if (newPicked.length === category.count) {
      setLoading(true);
      setStep('result');
      try {
        const res = await fetch('/api/saju', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'tarot',
            category: category.id,
            positions: category.positions,
            cards: newPicked.map((c, i) => ({
              position: category.positions[i],
              name: c.name,
              nameEn: c.nameEn,
              reversed: c.reversed
            }))
          })
        });

        const contentType = res.headers.get('Content-Type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          setResult(data.result || '카드의 메시지를 읽을 수 없습니다.');
          setLoading(false);
          return;
        }

        if (!res.body) {
          setResult('잠시 후 다시 시도해주세요.');
          setLoading(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = '';
        let first = true;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
        }
        // 풀이가 끝까지 다 써진 뒤에 한 번에 보여준다
        setResult(acc);
        setLoading(false);
      } catch {
        setResult('잠시 후 다시 시도해주세요.');
        setLoading(false);
      }
    }
  };

  return (
    <>
      <Head>
        <title>타로 — 천기소녀</title>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700;900&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #0a0015; color: #f0e6d3; font-family: 'Noto Sans KR', sans-serif; }
          @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
          @keyframes fadeIn { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
          .card-item { transition: transform 0.2s; cursor: pointer; }
          .card-item:hover { transform: translateY(-6px) scale(1.03); }
          .float { animation: float 3s ease-in-out infinite; }
          .fade-in { animation: fadeIn 0.6s ease forwards; }
          ${CARD_BACK_CSS}
        `}</style>
      </Head>

      <div style={{minHeight:'100vh',background:'#0a0015'}}>
        <div style={{position:'sticky',top:0,zIndex:100,background:'rgba(10,0,21,0.97)',backdropFilter:'blur(10px)',borderBottom:'1px solid #2d1560',padding:'14px 20px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <a href="/" style={{display:'flex',alignItems:'center',gap:'8px',color:'#e8c97a',fontSize:'18px',fontWeight:'900',textDecoration:'none',fontFamily:'serif',letterSpacing:'2px'}}><img src="/logo_symbol.png" alt="" style={{width:'24px',height:'24px',objectFit:'contain'}} />천기소녀</a>
          <div style={{fontSize:'13px',color:'#c49ae8'}}><svg width="14" height="18" viewBox="0 0 14 18" style={{verticalAlign:'-3px',marginRight:'5px'}} aria-hidden="true"><rect x="1" y="1" width="12" height="16" rx="2" fill="#2b1652" stroke="#e8c87e" /><path d="M7 5 L8 8 L11 9 L8 10 L7 13 L6 10 L3 9 L6 8 Z" fill="#e8c87e" /></svg>타로</div>
        </div>

        <div style={{maxWidth:'480px',margin:'0 auto',padding:'28px 20px 80px'}}>

          {step === 'intro' && (
            <div style={{textAlign:'center'}} className="fade-in">
              <div style={{position:'relative',height:'140px',marginBottom:'28px',display:'flex',justifyContent:'center',alignItems:'center'}} className="float">
                <img src="/cheongi_tarot_18_moon.jpg" alt="" style={{position:'absolute',width:'78px',borderRadius:'8px',border:'1px solid rgba(232,200,126,0.35)',boxShadow:'0 8px 24px rgba(0,0,0,0.5)',transform:'rotate(-16deg) translateX(-46px)',opacity:0.85}} />
                <img src="/cheongi_tarot_00_fool.jpg" alt="" style={{position:'relative',width:'92px',borderRadius:'8px',border:'1px solid rgba(232,200,126,0.6)',boxShadow:'0 10px 30px rgba(0,0,0,0.6)',zIndex:2}} />
                <img src="/cheongi_tarot_17_star.jpg" alt="" style={{position:'absolute',width:'78px',borderRadius:'8px',border:'1px solid rgba(232,200,126,0.35)',boxShadow:'0 8px 24px rgba(0,0,0,0.5)',transform:'rotate(16deg) translateX(46px)',opacity:0.85}} />
              </div>
              <h1 style={{fontFamily:'serif',fontSize:'28px',fontWeight:'900',color:'#f0e6d3',marginBottom:'12px',lineHeight:'1.4'}}>오늘 당신에게<br/><span style={{color:'#c49ae8'}}>어떤 카드</span>가 올까요?</h1>
              <div style={{width:'40px',height:'2px',background:'#6030a0',margin:'16px auto'}} />
              <p style={{fontSize:'13px',color:'#6040a0',fontStyle:'italic',marginBottom:'28px'}}>"카드는 이미 당신을 알고 있습니다"</p>

              {/* 카테고리 선택 */}
              <div style={{marginBottom:'28px',textAlign:'left'}}>
                <label style={{display:'block',fontSize:'12px',color:'rgba(200,180,240,0.5)',marginBottom:'10px',letterSpacing:'1px'}}>타로 종류 선택</label>
                <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
                  {CATEGORIES.map(c => (
                    <button key={c.id} onClick={() => startReading(c)}
                      style={{padding:'10px 14px 10px 10px',background:category.id===c.id?'linear-gradient(180deg,#3d2370,#26164a)':'linear-gradient(180deg,#2c1a52,#1c1036)',border:`1.5px solid ${category.id===c.id?'#c49ae8':'rgba(196,154,232,0.35)'}`,borderRadius:'12px',boxShadow:'0 6px 18px rgba(0,0,0,0.4)',color:category.id===c.id?'#e8c97a':'#d8c4f0',cursor:'pointer',textAlign:'left',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'12px'}}>
                      <img src={`/svc3/p_${c.img}.webp`} alt="" width="84" height="84" style={{width:'84px',height:'84px',objectFit:'cover',objectPosition:'center 28%',borderRadius:'8px',flexShrink:0,border:'1px solid rgba(196,154,232,0.3)'}} />
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'14px',fontWeight:category.id===c.id?'700':'400',marginBottom:'3px'}}>{c.label}</div>
                        <div style={{fontSize:'11px',color:category.id===c.id?'rgba(232,200,126,0.75)':'rgba(216,196,240,0.6)'}}>{c.desc}</div>
                      </div>
                      <div style={{fontSize:'12px',fontWeight:'700',color:'#c49ae8',border:'1px solid #c49ae8',borderRadius:'8px',padding:'2px 8px',whiteSpace:'nowrap'}}>{c.price}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={() => startReading()} style={{width:'100%',background:'linear-gradient(135deg,#3d1560,#6030a0)',color:'#e8c97a',padding:'16px',border:'1.5px solid #9060d0',borderRadius:'6px',fontSize:'16px',fontWeight:'800',cursor:'pointer',letterSpacing:'1px',fontFamily:'serif'}}>
                {category.label} 카드 펼치기
              </button>
            </div>
          )}

          {step === 'pick' && (
            <div className="fade-in">
              <div style={{textAlign:'center',marginBottom:'20px'}}>
                <h2 style={{fontFamily:'serif',fontSize:'20px',color:'#c49ae8',marginBottom:'8px'}}>
                  {picked.length < category.count
                    ? `${category.positions[picked.length]} 카드를 선택하세요`
                    : '카드를 모두 선택했어요'}
                </h2>
                <p style={{fontSize:'13px',color:'#6040a0'}}>
                  {picked.length} / {category.count} 장 선택됨
                </p>
              </div>

              {/* 선택된 카드 표시 */}
              {picked.length > 0 && (
                <div style={{display:'flex',gap:'8px',justifyContent:'center',marginBottom:'20px'}}>
                  {picked.map((card, i) => (
                    <div key={card.id} style={{textAlign:'center',background:'rgba(120,50,200,0.2)',border:'1.5px solid #9060d0',borderRadius:'8px',padding:'8px',flex:1}}>
                      <img src={card.img} alt={card.name} style={{width:'100%',aspectRatio:'2/3',objectFit:'cover',borderRadius:'4px',marginBottom:'6px',transform:card.reversed?'rotate(180deg)':'none'}} />
                      <div style={{fontSize:'10px',color:'#c49ae8'}}>{category.positions[i]}</div>
                      <div style={{fontSize:'11px',color:'#9070b0',marginTop:'2px'}}>{card.name}</div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'10px'}}>
                {cards.slice(0, 16).map((card, idx) => {
                  const isPicked = picked.find(p => p.id === card.id);
                  return (
                    <div key={card.id} onClick={() => !isPicked && pickCard(card)}
                      className={isPicked ? '' : 'cb-pick'}
                      style={{cursor:isPicked?'default':'pointer'}}>
                      <CardBack picked={!!isPicked} idx={idx} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 'result' && (
            <div className="fade-in">
              {/* 뽑힌 카드들 — 로딩 여부와 상관없이 바로 보여줌 */}
              <div style={{display:'flex',gap:'8px',marginBottom:'24px'}}>
                {picked.map((card, i) => (
                  <div key={card.id} style={{flex:1,textAlign:'center',background:'rgba(120,50,200,0.15)',border:'1.5px solid #6030a0',borderRadius:'10px',padding:'12px 8px'}}>
                    <img src={card.img} alt={card.name} className="float" style={{width:'100%',aspectRatio:'2/3',objectFit:'cover',borderRadius:'6px',marginBottom:'8px',border:'1px solid rgba(232,200,126,0.2)',transform:card.reversed?'rotate(180deg)':'none'}} />
                    <div style={{fontSize:'10px',color:'#9060d0',marginBottom:'2px'}}>{category.positions[i]}</div>
                    <div style={{fontSize:'12px',color:'#c49ae8',fontWeight:'700'}}>{card.name}</div>
                    {card.reversed && <div style={{fontSize:'10px',color:'#6040a0',marginTop:'2px'}}>역방향</div>}
                  </div>
                ))}
              </div>

              {loading ? (
                <div style={{textAlign:'center',padding:'40px 0'}}>
                  <div style={{fontSize:'40px',marginBottom:'16px'}} className="float">🔮</div>
                  <p style={{fontSize:'16px',color:'#c49ae8'}}>{LOADING_MESSAGES[loadingMsgIdx]}</p>
                </div>
              ) : (
                <>
                  {/* 해석 */}
                  <div style={{background:'#1a0a2a',border:'1px solid #3d1560',borderRadius:'8px',padding:'24px',marginBottom:'20px',lineHeight:'1.9',fontSize:'15px',whiteSpace:'pre-wrap',color:'#f0e6d3'}}>
                    {result}
                  </div>

                  <button onClick={()=>{setStep('intro');setPicked([]);}} style={{width:'100%',background:'linear-gradient(135deg,#3d1560,#6030a0)',color:'#e8c97a',padding:'14px',border:'1.5px solid #9060d0',borderRadius:'6px',fontSize:'15px',fontWeight:'700',cursor:'pointer',fontFamily:'serif',marginBottom:'12px'}}>
                    다시 뽑기
                  </button>
                  <a href="/" style={{display:'block',textAlign:'center',color:'#6040a0',fontSize:'13px',textDecoration:'none',padding:'10px'}}>← 처음으로</a>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
