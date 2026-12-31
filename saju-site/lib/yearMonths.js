import { sipsin } from './myeongri';

// 신년운세 저장용 카드에 들어갈 돈 들어오는 달·좋은 달·조심할 달과 한마디를 계산으로 고른다.
// AI가 달을 매번 다르게 고르지 않게, 풀이 본문과 카드가 같은 달을 쓰도록 여기서 한 번만 정한다.
// 기준: 신강·신약에 도움이 되는 기운인지(억부) + 일지와의 충·합 + 천을귀인
const CHUNG = { 자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인', 묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사' };
const YUKHAP = { 자: '축', 축: '자', 인: '해', 해: '인', 묘: '술', 술: '묘', 진: '유', 유: '진', 사: '신', 신: '사', 오: '미', 미: '오' };
const CHEONEUL = { 갑: ['축', '미'], 무: ['축', '미'], 경: ['축', '미'], 을: ['자', '신'], 기: ['자', '신'], 병: ['해', '유'], 정: ['해', '유'], 임: ['사', '묘'], 계: ['사', '묘'], 신: ['인', '오'] };
const GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };

const GOOD_TAG = {
  비견: '내 힘이 붙는 달', 겁재: '함께하면 풀리는 달', 식신: '여유가 생기는 달', 상관: '아이디어가 통하는 달', 편재: '돈 기회가 생기는 달',
  정재: '돈이 모이는 달', 편관: '도전하기 좋은 달', 정관: '인정받는 달', 편인: '배우면 남는 달', 정인: '도움이 들어오는 달',
};
const CARE_TAG = {
  비견: '고집 조심', 겁재: '지출 조심', 식신: '늘어짐 조심', 상관: '말조심', 편재: '충동구매 조심',
  정재: '욕심 조심', 편관: '무리 조심', 정관: '부담 조심', 편인: '생각 많은 달', 정인: '결정은 천천히',
};
const MOTTO = {
  비견: '내 힘으로 서는 해', 겁재: '사람도 돈도 나눠 쓰는 해', 식신: '좋아하는 일이 커지는 해', 상관: '할 말 하고 새로 시작하는 해',
  편재: '기회가 넓게 들어오는 해', 정재: '차곡차곡 쌓이는 해', 편관: '버틴 만큼 단단해지는 해', 정관: '내 자리가 잡히는 해',
  편인: '배우고 방향을 바꾸는 해', 정인: '도와주는 사람이 생기는 해',
};

// months: [{ month: 1, pillar: '신축' }, ...]
export function pickMonths({ ilgan, dayJi, singang, months }) {
  const helps = singang === '신약' ? ['비겁', '인성'] : ['식상', '재성', '관성'];
  const w = (s) => (helps.includes(GROUP[s]) ? 1 : -1);
  const scored = months.map(({ month, pillar }) => {
    const g = sipsin(ilgan, pillar[0]);
    const j = sipsin(ilgan, pillar[1], true);
    const chung = CHUNG[dayJi] === pillar[1];
    let score = w(g) + 1.4 * w(j);
    if (chung) score -= 1.6;
    if (YUKHAP[dayJi] === pillar[1]) score += 0.7;
    if (CHEONEUL[ilgan]?.includes(pillar[1])) score += 0.8;
    return { month, g, j, chung, score };
  });
  const byMonth = (a, b) => a.month - b.month;
  const sorted = [...scored].sort((a, b) => b.score - a.score || a.month - b.month);
  const good = sorted.slice(0, 3).sort(byMonth).map((x) => ({ month: x.month, tag: GOOD_TAG[w(x.j) > 0 ? x.j : x.g] }));
  const care = sorted.slice(-3).sort(byMonth).map((x) => ({ month: x.month, tag: x.chung ? '변화가 많은 달' : CARE_TAG[w(x.j) > 0 ? x.g : x.j] }));
  // 돈 들어오는 달: 재성(돈)이 가장 또렷한 달, 그다음은 돈을 만드는 식상. 조심할 달과는 겹치지 않게 한다
  const pt = (s, a, b) => (GROUP[s] === '재성' ? a : GROUP[s] === '식상' ? b : 0);
  const careSet = care.map((x) => x.month);
  const money = scored.filter((x) => !careSet.includes(x.month))
    .map((x) => ({ month: x.month, p: pt(x.j, 1.4, 0.5) + pt(x.g, 1, 0.3), score: x.score }))
    .sort((a, b) => b.p - a.p || b.score - a.score || a.month - b.month)
    .slice(0, 2).sort(byMonth).map((x) => x.month);
  return { good, care, money };
}

export function buildYearCard({ year, yearPillar, ilgan, dayJi, singang, months }) {
  return { year: String(year), motto: MOTTO[sipsin(ilgan, yearPillar[0])] || '', ...pickMonths({ ilgan, dayJi, singang, months }) };
}
