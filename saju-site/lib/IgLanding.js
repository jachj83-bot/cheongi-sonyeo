import Head from 'next/head';
import { useRouter } from 'next/router';

// 인스타그램 전용 작은 첫 화면. 메뉴를 3개로 줄여서 릴스 보고 들어온 사람이 바로 고르게 한다.
// /ig 는 바이오 링크용 기본 3개, /ig/gunghap · /ig/tarot · /ig/sinnyeon 은 릴스 주제별 3개.
// 주소에 붙어 온 utm_ 값은 버튼 링크에도 그대로 넘겨서 어디서 왔는지 이어서 볼 수 있게 한다.
export const IG_SETS = {
  default: {
    head: '보고 싶은 것 하나만 골라요',
    buttons: [
      { href: '/gunghap', tag: '무료', title: '궁합 점수 무료로 보기', sub: '방금 본 릴스처럼, 우리 둘은 몇 점일까?' },
      { href: '/tarot?cat=daily', tag: '무료', title: '오늘의 타로 1장 뽑기', sub: '지금 나에게 필요한 메시지 한 장' },
      { href: '/sinnyeon?year=2027', tag: 'BEST · ₩7,900', title: '2027 신년운세', sub: '정미년 상·하반기, 돈·사람·일이 들어오는 때' },
    ],
  },
  gunghap: {
    head: '방금 릴스에서 본 궁합, 여기 있어요',
    buttons: [
      { href: '/gunghap', tag: '무료', title: '궁합 점수 무료로 보기', sub: '우리 둘은 몇 점일까? 30초면 끝' },
      { href: '/unse/pair', tag: '₩9,900', title: '2인 정밀 궁합', sub: '점수 너머, 둘의 속궁합과 앞날' },
      { href: '/tonghap', tag: 'BEST · ₩24,900', title: '궁합 + 타로 통합', sub: '사주에 카드 3장과 내 고민까지 함께' },
    ],
  },
  tarot: {
    head: '방금 릴스에서 본 타로, 여기 있어요',
    buttons: [
      { href: '/tarot?cat=daily', tag: '무료', title: '오늘의 타로 1장 뽑기', sub: '지금 나에게 필요한 메시지 한 장' },
      { href: '/tarot?cat=love', tag: '무료', title: '연애 타로 3장', sub: '그 사람의 마음과 우리의 앞날' },
      { href: '/tonghap', tag: 'BEST · ₩24,900', title: '사주 + 타로 통합', sub: '사주에 카드 3장과 내 고민까지 함께' },
    ],
  },
  sinnyeon: {
    head: '방금 릴스에서 본 2027 운세, 여기 있어요',
    buttons: [
      { href: '/#start', tag: '무료', title: '내 사주 무료로 보기', sub: '타고난 기질과 대운, 30초면 끝' },
      { href: '/sinnyeon?year=2027', tag: 'BEST · ₩7,900', title: '2027 신년운세', sub: '정미년 상·하반기, 돈·사람·일이 들어오는 때' },
      { href: '/tonghap', tag: '₩24,900', title: '사주 + 타로 통합', sub: '사주에 카드 3장과 내 고민까지 함께' },
    ],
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
        <meta name="description" content="궁합 점수, 오늘의 타로는 무료. 2027 신년운세까지 천기소녀가 풀어드려요." />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #0c0c0f; color: #EDE9F2; font-family: 'Noto Sans KR', sans-serif; }
          .ig-btn { display:flex; align-items:center; gap:14px; text-decoration:none; background:#16151c; border:1px solid rgba(232,200,126,.28); border-radius:14px; padding:18px 18px; transition: transform .15s, border-color .15s; }
          .ig-btn:active { transform: scale(.98); }
          .ig-btn.best { background: linear-gradient(135deg, rgba(232,200,126,.16), rgba(155,109,214,.12)); border-color: rgba(232,200,126,.6); }
        `}</style>
      </Head>
      <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at 50% 0%, #2a2150 0%, #0c0c0f 60%)' }}>
        <div style={{ maxWidth: '440px', margin: '0 auto', padding: '36px 18px 40px', textAlign: 'center' }}>
          <img src="/hero_girl2.webp" alt="천기소녀" style={{ width: '112px', height: '112px', objectFit: 'cover', objectPosition: 'center 20%', borderRadius: '50%', border: '2px solid rgba(232,200,126,.6)', marginBottom: '14px' }} />
          <h1 style={{ fontFamily: "'Noto Serif KR', serif", fontSize: '24px', fontWeight: 700, color: '#E8C87E', marginBottom: '6px' }}>천기소녀의 운세함</h1>
          <p style={{ fontSize: '13px', color: 'rgba(237,233,242,.55)', marginBottom: '26px' }}>{set.head}</p>

          <div style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
            {set.buttons.map((b, i) => (
              <a key={b.href} href={withUtm(b.href, query)} className={`ig-btn${b.tag.startsWith('BEST') ? ' best' : ''}`}>
                <span style={{ flex: 'none', width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(232,200,126,.14)', color: '#E8C87E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '15px' }}>{i + 1}</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'block', fontSize: '16px', fontWeight: 700, color: '#fff' }}>{b.title}</span>
                  <span style={{ display: 'block', fontSize: '12px', color: 'rgba(237,233,242,.55)', marginTop: '3px' }}>{b.sub}</span>
                </span>
                <span style={{ flex: 'none', fontSize: '11px', fontWeight: 700, color: b.tag.startsWith('BEST') ? '#0c0c0f' : '#E8C87E', background: b.tag.startsWith('BEST') ? '#E8C87E' : 'transparent', border: '1px solid rgba(232,200,126,.6)', borderRadius: '10px', padding: '3px 8px', whiteSpace: 'nowrap' }}>{b.tag}</span>
              </a>
            ))}
          </div>

          <a href={withUtm('/#start', query)} style={{ display: 'block', marginTop: '18px', textDecoration: 'none', background: 'rgba(155,109,214,.12)', border: '1px solid rgba(196,154,232,.35)', borderRadius: '12px', padding: '14px 16px' }}>
            <span style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#d9c2f2' }}>고민이 있다면 천기소녀한테 1:1로 물어봐</span>
            <span style={{ display: 'block', fontSize: '12px', color: 'rgba(237,233,242,.5)', marginTop: '3px' }}>내 사주 무료로 보고, 결과 화면에서 바로 물어보기 →</span>
          </a>

          <a href="/" style={{ display: 'inline-block', marginTop: '22px', fontSize: '12px', color: 'rgba(237,233,242,.4)', textDecoration: 'underline' }}>다른 운세 전체 보기</a>
        </div>
      </div>
    </>
  );
}

