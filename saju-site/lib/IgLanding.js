import Head from 'next/head';
import { useRouter } from 'next/router';

// 인스타그램 전용 작은 첫 화면. 릴스 보고 들어온 사람이 "결과가 궁금해서" 누르게,
// 서비스 이름 대신 질문으로 보여준다. 무료 2개 → 결과 → 유료 1개(강조) 흐름.
// /ig 는 바이오 링크용 기본, /ig/gunghap · /ig/tarot · /ig/sinnyeon · /ig/mbti 는 릴스 주제별.
// 주소에 붙어 온 utm_ 값은 버튼 링크에도 그대로 넘겨서 어디서 왔는지 이어서 볼 수 있게 한다.
const ASK = {
  title: '혼자 고민하고 있는 일이 있나요?',
  sub: '연애, 재회, 이직, 금전 고민까지',
  cta: '천기소녀에게 1:1로 물어보기 →',
  note: '내 사주를 무료로 본 뒤, 결과 화면에서 바로 물어볼 수 있어요',
};

export const IG_SETS = {
  default: {
    head: '나에게 다가올 인연과 기회, 천기소녀가 미리 알려줄게요',
    cards: [
      { href: '/#start', tag: '무료', title: '내 MBTI, 사주로 보면 어떤 사람일까?', sub: '정통 명리학에 내 MBTI를 겹쳐 보는 타고난 기질과 10년 대운', cta: '사주 × MBTI 무료로 보기 →' },
      { href: '/gunghap', tag: '무료', title: '우리 둘, 정말 잘 맞는 인연일까?', sub: '썸부터 연애, 결혼까지 우리 둘의 궁합 점수', cta: '내 궁합 점수 확인하기 →' },
      { href: '/tarot?cat=daily', tag: '무료', title: '오늘 나에게 어떤 일이 생길까?', sub: '지금 나에게 필요한 타로 메시지 한 장', cta: '오늘의 타로 뽑기 →' },
    ],
    best: { href: '/sinnyeon?year=2027', label: '2027 정미년 신년운세', title: '2027년, 내 인생의 전환점은 언제일까?', sub: '돈이 들어오는 시기부터 새로운 인연, 직장운, 조심해야 할 시기까지', cta: '내 2027년 운세 확인하기 · 7,900원' },
  },
  gunghap: {
    head: '방금 릴스에서 본 궁합, 우리 둘은 몇 점일까요?',
    cards: [
      { href: '/gunghap', tag: '무료', title: '우리 둘, 정말 잘 맞는 인연일까?', sub: '생년월일만 넣으면 30초 만에 궁합 점수', cta: '내 궁합 점수 확인하기 →' },
      { href: '/unse/pair', tag: '9,900원', title: '점수 뒤에 숨은 우리 둘의 속마음은?', sub: '서로 끌리는 이유, 부딪히는 지점, 앞으로의 흐름', cta: '2인 정밀 궁합 보기 →' },
    ],
    best: { href: '/tonghap', label: '궁합 + 타로 통합', title: '그 사람, 지금 나를 어떻게 생각할까?', sub: '두 사람의 사주에 타로 3장과 내 고민까지 함께', cta: '통합 풀이 받기 · 24,900원' },
  },
  tarot: {
    head: '방금 릴스에서 본 타로, 나도 한 장 뽑아볼까요?',
    cards: [
      { href: '/tarot?cat=daily', tag: '무료', title: '오늘 나에게 어떤 일이 생길까?', sub: '지금 나에게 필요한 타로 메시지 한 장', cta: '오늘의 타로 뽑기 →' },
      { href: '/tarot?cat=love', tag: '무료', title: '그 사람의 마음, 지금 어디쯤일까?', sub: '그 사람의 속마음과 우리의 앞날, 카드 3장', cta: '연애 타로 뽑기 →' },
    ],
    best: { href: '/tonghap', label: '사주 + 타로 통합', title: '타고난 흐름까지 같이 보면 답이 보일까?', sub: '내 사주에 타로 3장과 내 고민까지 함께', cta: '통합 풀이 받기 · 24,900원' },
  },
  sinnyeon: {
    head: '방금 릴스에서 본 2027년, 나에게는 어떤 해일까요?',
    cards: [
      { href: '/#start', tag: '무료', title: '내 MBTI, 사주로 보면 어떤 사람일까?', sub: '정통 명리학에 내 MBTI를 겹쳐 보는 타고난 기질과 10년 대운', cta: '사주 × MBTI 무료로 보기 →' },
      { href: '/tarot?cat=daily', tag: '무료', title: '오늘 나에게 어떤 일이 생길까?', sub: '지금 나에게 필요한 타로 메시지 한 장', cta: '오늘의 타로 뽑기 →' },
    ],
    best: { href: '/sinnyeon?year=2027', label: '2027 정미년 신년운세', title: '2027년, 내 인생의 전환점은 언제일까?', sub: '돈이 들어오는 시기부터 새로운 인연, 직장운, 조심해야 할 시기까지', cta: '내 2027년 운세 확인하기 · 7,900원' },
  },
  mbti: {
    head: '방금 릴스에서 본 MBTI 사주, 나는 어떤 타입일까요?',
    cards: [
      { href: '/#start', tag: '무료', title: '내 MBTI, 사주로 보면 어떤 사람일까?', sub: '정통 명리학에 내 MBTI를 겹쳐 보는 타고난 기질과 10년 대운', cta: '사주 × MBTI 무료로 보기 →' },
      { href: '/gunghap', tag: '무료', title: '우리 둘, 정말 잘 맞는 인연일까?', sub: '생년월일만 넣으면 30초 만에 궁합 점수', cta: '내 궁합 점수 확인하기 →' },
    ],
    best: { href: '/sinnyeon?year=2027', label: '2027 정미년 신년운세', title: '2027년, 내 인생의 전환점은 언제일까?', sub: '돈이 들어오는 시기부터 새로운 인연, 직장운, 조심해야 할 시기까지', cta: '내 2027년 운세 확인하기 · 7,900원' },
  },
};

function withUtm(href, query) {
  const utm = Object.entries(query || {}).filter(([k]) => k.startsWith('utm_'));
  if (!utm.length) return href;
  const qs = utm.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&');
  const [path, hash] = href.split('#');
  return path + (path.includes('?') ? '&' : '?') + qs + (hash ? '#' + hash : '');
}

export default function IgLanding({ topic }) {
  const { query } = useRouter();
  const set = IG_SETS[topic] || IG_SETS.default;
  return (
    <>
      <Head>
        <title>천기소녀의 운세함</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="description" content="사주 × MBTI, 우리 둘 궁합 점수, 오늘의 타로는 무료. 2027년 내 인생의 전환점까지 천기소녀가 미리 알려줄게요." />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #0c0c0f; color: #EDE9F2; font-family: 'Noto Sans KR', sans-serif; }
          .ig-card { display:block; text-decoration:none; background:#16151c; border:1px solid rgba(232,200,126,.28); border-radius:16px; padding:18px 18px 16px; transition: transform .15s, border-color .15s; }
          .ig-card:active { transform: scale(.98); }
          .ig-cta { display:block; margin-top:14px; text-align:center; font-size:14px; font-weight:700; color:#E8C87E; border:1px solid rgba(232,200,126,.55); border-radius:10px; padding:11px 10px; }
          .ig-best { display:block; text-decoration:none; background: linear-gradient(135deg, rgba(232,200,126,.18), rgba(155,109,214,.16)); border:1.5px solid rgba(232,200,126,.75); border-radius:18px; padding:20px 18px 18px; transition: transform .15s; }
          .ig-best:active { transform: scale(.98); }
          .ig-best-cta { display:block; margin-top:16px; text-align:center; font-size:15px; font-weight:700; color:#1a1408; background:#F2CF6B; border-radius:12px; padding:14px 10px; box-shadow: 0 6px 18px rgba(242,207,107,.25); }
        `}</style>
      </Head>
      <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at 50% 0%, #2a2150 0%, #0c0c0f 60%)' }}>
        <div style={{ maxWidth: '440px', margin: '0 auto', padding: '36px 16px 40px', textAlign: 'center' }}>
          <img src="/hero_girl2.webp" alt="천기소녀" style={{ width: '104px', height: '104px', objectFit: 'cover', objectPosition: 'center 20%', borderRadius: '50%', border: '2px solid rgba(232,200,126,.6)', marginBottom: '14px' }} />
          <h1 style={{ fontFamily: "'Noto Serif KR', serif", fontSize: '25px', fontWeight: 700, color: '#E8C87E', marginBottom: '8px' }}>천기소녀의 운세함</h1>
          <p style={{ fontSize: '14px', lineHeight: 1.55, color: 'rgba(237,233,242,.75)', marginBottom: '24px', wordBreak: 'keep-all' }}>{set.head}</p>

          <div style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
            {set.cards.map((c, i) => (
              <a key={c.href} href={withUtm(c.href, query)} className="ig-card">
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#E8C87E', letterSpacing: '.04em' }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#E8C87E', border: '1px solid rgba(232,200,126,.6)', borderRadius: '10px', padding: '2px 9px' }}>{c.tag}</span>
                </span>
                <span style={{ display: 'block', fontSize: '17px', fontWeight: 700, color: '#fff', lineHeight: 1.4, wordBreak: 'keep-all' }}>{c.title}</span>
                <span style={{ display: 'block', fontSize: '13px', color: 'rgba(237,233,242,.6)', marginTop: '5px', lineHeight: 1.5, wordBreak: 'keep-all' }}>{c.sub}</span>
                <span className="ig-cta">{c.cta}</span>
              </a>
            ))}

            <a href={withUtm(set.best.href, query)} className="ig-best" style={{ marginTop: '4px' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#E8C87E' }}>{set.best.label}</span>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#1a1408', background: '#E8C87E', borderRadius: '10px', padding: '2px 9px' }}>BEST</span>
              </span>
              <span style={{ display: 'block', fontSize: '19px', fontWeight: 700, color: '#fff', lineHeight: 1.4, wordBreak: 'keep-all' }}>{set.best.title}</span>
              <span style={{ display: 'block', fontSize: '13px', color: 'rgba(237,233,242,.7)', marginTop: '6px', lineHeight: 1.55, wordBreak: 'keep-all' }}>{set.best.sub}</span>
              <span className="ig-best-cta">{set.best.cta}</span>
            </a>
          </div>

          <a href={withUtm('/#start', query)} style={{ display: 'block', marginTop: '18px', textAlign: 'left', textDecoration: 'none', background: 'rgba(155,109,214,.14)', border: '1px solid rgba(196,154,232,.4)', borderRadius: '14px', padding: '16px 18px' }}>
            <span style={{ display: 'block', fontSize: '15px', fontWeight: 700, color: '#e4d0f7' }}>{ASK.title}</span>
            <span style={{ display: 'block', fontSize: '13px', color: 'rgba(237,233,242,.6)', marginTop: '4px' }}>{ASK.sub}</span>
            <span style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#d9c2f2', marginTop: '10px' }}>{ASK.cta}</span>
            <span style={{ display: 'block', fontSize: '11px', color: 'rgba(237,233,242,.4)', marginTop: '4px', wordBreak: 'keep-all' }}>{ASK.note}</span>
          </a>

          <a href="/" style={{ display: 'inline-block', marginTop: '24px', fontSize: '13px', color: 'rgba(237,233,242,.5)', textDecoration: 'underline' }}>나에게 맞는 운세 더 찾아보기</a>
        </div>
      </div>
    </>
  );
}
