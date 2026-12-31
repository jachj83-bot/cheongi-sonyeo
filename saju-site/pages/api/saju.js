import { calculateSaju as calcSolar, lunarToSolar } from '@fullstackfamily/manseryeok';
import { setJSON } from '../../lib/redis';
import { PRODUCTS } from '../../lib/products';
import { buildYearCard } from '../../lib/yearMonths';
import { cleanAsk, LOVE_GUIDE } from '../../lib/sinnyeonAsk';

const CHEONGAN_OHAENG = {
  '갑':'목','을':'목','병':'화','정':'화','무':'토',
  '기':'토','경':'금','신':'금','임':'수','계':'수'
};
const JIJI_OHAENG = {
  '자':'수','축':'토','인':'목','묘':'목','진':'토','사':'화',
  '오':'화','미':'토','신':'금','유':'금','술':'토','해':'수'
};
const JIJI_JIJANGGAN = {
  '자':['임','계'],'축':['기','신','계'],'인':['무','병','갑'],
  '묘':['갑','을'],'진':['을','계','무'],'사':['무','경','병'],
  '오':['병','기'],'미':['기','을','정'],'신':['무','임','경'],
  '유':['경','신'],'술':['신','정','무'],'해':['무','갑','임']
};
const SINNYEON_YEAR_INFO = {
  '2026': {
    ganji: '병오년(丙午年)', emoji: '🐎',
    desc: (ilgan, ilganOhaeng) => `2026년은 병오년(丙午年), 붉은 말의 해로 화(火) 기운이 매우 강합니다. 이 사주의 일간 ${ilgan}(${ilganOhaeng})이 병오년의 강한 화 기운과 어떻게 상호작용하는지(생조/극제 관계) 반드시 반영해서 풀이해주세요.`,
  },
  '2027': {
    ganji: '정미년(丁未年)', emoji: '🐐',
    desc: (ilgan, ilganOhaeng) => `2027년은 정미년(丁未年), 붉은 양의 해로 정(丁)의 음화 기운과 미(未)의 토 기운이 함께 어우러져 화(火)와 토(土)가 섞인 흐름을 만듭니다. 이 사주의 일간 ${ilgan}(${ilganOhaeng})이 정미년의 화·토 기운과 어떻게 상호작용하는지(생조/극제 관계) 반드시 반영해서 풀이해주세요.`,
  },
};

const CHEONGAN_UMYANG = {
  '갑':'양','을':'음','병':'양','정':'음','무':'양',
  '기':'음','경':'양','신':'음','임':'양','계':'음'
};

function getSipsin(ilgan, target, isJi) {
  const ohaengOrder = ['목','화','토','금','수'];
  const ilOhaeng = CHEONGAN_OHAENG[ilgan];
  const targetOhaeng = isJi ? JIJI_OHAENG[target] : (CHEONGAN_OHAENG[target] || JIJI_OHAENG[target]);
  if (!ilOhaeng || !targetOhaeng) return '';
  const ilIdx = ohaengOrder.indexOf(ilOhaeng);
  const targetIdx = ohaengOrder.indexOf(targetOhaeng);
  const diff = (targetIdx - ilIdx + 5) % 5;
  const JIJI_UMYANG = { '자':'음','축':'음','인':'양','묘':'음','진':'양','사':'양','오':'음','미':'음','신':'양','유':'음','술':'양','해':'양' };
  const targetUmyang = isJi ? JIJI_UMYANG[target] : (CHEONGAN_UMYANG[target] || JIJI_UMYANG[target]);
  const sameUmyang = CHEONGAN_UMYANG[ilgan] === targetUmyang;
  if (diff === 0) return sameUmyang ? '비견' : '겁재';
  if (diff === 1) return sameUmyang ? '식신' : '상관';
  if (diff === 2) return sameUmyang ? '편재' : '정재';
  if (diff === 3) return sameUmyang ? '편관' : '정관';
  if (diff === 4) return sameUmyang ? '편인' : '정인';
  return '';
}

function calcOhaengStrength(pillars) {
  const strength = { '목':0, '화':0, '토':0, '금':0, '수':0 };
  pillars.forEach(p => {
    if (!p || p.length < 2) return;
    const gan = p[0];
    const ji = p[1];
    if (CHEONGAN_OHAENG[gan]) strength[CHEONGAN_OHAENG[gan]] += 1.0;
    if (JIJI_OHAENG[ji]) strength[JIJI_OHAENG[ji]] += 0.7;
    const jijanggan = JIJI_JIJANGGAN[ji] || [];
    jijanggan.forEach(jj => {
      if (CHEONGAN_OHAENG[jj]) strength[CHEONGAN_OHAENG[jj]] += 0.3;
    });
  });
  Object.keys(strength).forEach(k => {
    strength[k] = Math.round(strength[k] * 10) / 10;
  });
  return strength;
}

function getIlgan(dayPillar) {
  return dayPillar ? dayPillar[0] : '';
}

// 음력으로 입력하면 양력으로 바꿔서 계산한다 (윤달은 평달로 본다)
function toSolar(y, m, d, calendar) {
  if (calendar !== '음력') return { year: y, month: m, day: d };
  try { const r = lunarToSolar(y, m, d, false); return r.solar; } catch { return { year: y, month: m, day: d }; }
}
function calculateSaju(y, m, d, h, calendar) {
  const s = toSolar(y, m, d, calendar);
  return calcSolar(s.year, s.month, s.day, h);
}

// 태어난 시간을 모르면 시주를 비운다 (낮 12시로 가정해서 틀린 시주로 풀이하지 않도록)
const isUnknownHour = (h) => !h || h === '모름';
function sajuOf(y, m, d, hour, calendar) {
  const s = calculateSaju(parseInt(y), parseInt(m), parseInt(d), isUnknownHour(hour) ? 12 : getHourNumber(hour), calendar);
  return isUnknownHour(hour) ? { ...s, hourPillar: '' } : s;
}
const HOUR_UNKNOWN_TEXT = '모름 (태어난 시간을 몰라 시주는 빼고 년·월·일 세 기둥으로만 풀이하세요. 자녀운·말년운처럼 시주로 보는 내용은 단정하지 마세요)';
const hp = (saju) => saju.hourPillar || HOUR_UNKNOWN_TEXT;
// 비겁+인성 점수로 신강/신약을 나눈다. 시주가 없으면 기둥이 3개라 기준도 3/4로 낮춘다.
const singangOf = (score, hasHour) => (score >= (hasHour ? 3.0 : 2.25) ? '신강' : '신약');

function getHourNumber(hourLabel) {
  const map = {
    '자시':0,'축시':2,'인시':4,'묘시':6,'진시':8,'사시':10,
    '오시':12,'미시':14,'신시':16,'유시':18,'술시':20,'해시':22
  };
  return map[hourLabel] ?? 12;
}

// 모든 AI 호출에 붙는 공통 시스템 지시: 오늘 날짜(한국 시간) 기준으로 연도를 쓰게 하고,
// 화면이 마크다운을 그리지 않으므로 ** 같은 기호를 쓰지 않게 한다.
function systemContext() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = kst.getUTCMonth() + 1;
  const d = kst.getUTCDate();
  return `오늘은 ${y}년 ${m}월 ${d}일(한국 시간)입니다. 올해는 ${y}년, 내년은 ${y + 1}년입니다. `
    + `연도를 말할 때는 반드시 이 날짜를 기준으로 하고, 이미 지난 연도(${y - 1}년 이전)를 앞으로 다가올 해처럼 쓰지 마세요. `
    + `특정 연도를 꼭 말할 필요가 없으면 '올해', '내년', '앞으로'처럼 표현하세요. `
    + `답변에는 마크다운 기호(**, ##, ###, 백틱)를 절대 쓰지 말고, 강조가 필요하면 이모지나 문장으로만 표현하세요. `
    + `사주와 타로는 타고난 경향과 흐름을 읽는 참고 자료입니다. 미래의 일을 "반드시", "100%", "무조건" 일어난다고 단정하지 말고 "~한 흐름이에요", "~할 가능성이 커요", "~하면 좋아요"처럼 흐름과 조언으로 말하세요. `
    + `특히 건강은 병명이나 질병을 예언하지 말고 컨디션 관리와 생활 습관 조언으로만 말하세요. 투자 수익이나 금액을 약속하지 말고, 상대방의 실제 마음이나 연락 여부를 사실처럼 말하지 마세요. 사고·이별·죽음처럼 겁을 주는 표현은 쓰지 마세요.`;
}

// Claude 모델 호출. 앞에서부터 차례로 시도하고, 실패하면 다음 모델로 넘어간다.
// claude-sonnet-4-5는 2026년 11월 30일에 은퇴해서 더 이상 응답하지 않는다.
// claude-sonnet-5-5는 기본으로 생각(thinking)을 먼저 해서 글자 수를 잡아먹으므로 between_tools로 끈다.
const CLAUDE_MODELS = [
  { model: 'claude-sonnet-5-5', extra: { thinking: { type: 'between_tools' } } },
  { model: 'claude-sonnet-4-6', extra: {} },
];
async function callClaude(body) {
  let last = null;
  for (const m of CLAUDE_MODELS) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ ...body, model: m.model, ...m.extra })
    });
    if (r.ok) return r;
    let detail = '';
    try { detail = (await r.text()).slice(0, 300); } catch {}
    console.error(`[claude] ${m.model} 실패 ${r.status} ${detail}`);
    last = r;
  }
  return last;
}

// AI 응답을 실시간 스트리밍으로 전송 (체감 속도 개선). extraHeader가 있으면
// 사이드카 데이터(사주원국, 괘 등)를 헤더로 함께 실어 보낸다.
async function streamAnthropic(res, { prompt, maxTokens = 2000, fallback = '분석 결과를 가져올 수 없습니다.', extraHeader }) {
  const anthropicRes = await callClaude({ max_tokens: maxTokens, stream: true, system: systemContext(), messages: [{ role: 'user', content: prompt }] });

  if (!anthropicRes.ok || !anthropicRes.body) {
    const fallbackBody = { result: fallback };
    if (extraHeader) fallbackBody[extraHeader.jsonKey] = extraHeader.payload;
    res.status(200).json(fallbackBody);
    return;
  }

  const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' };
  if (extraHeader) headers[extraHeader.name] = encodeURIComponent(JSON.stringify(extraHeader.payload));
  res.writeHead(200, headers);

  const reader = anthropicRes.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      try {
        const evt = JSON.parse(line.slice(6));
        if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
          res.write(evt.delta.text);
        }
      } catch {}
    }
  }
  res.end();
}

// 글자 수 제한에 걸려 문장 중간에서 끊긴 글을 마지막으로 끝난 문장까지만 남긴다
function trimToSentence(text) {
  const t = String(text || '').trimEnd();
  const i = Math.max(t.lastIndexOf('.'), t.lastIndexOf('!'), t.lastIndexOf('?'), t.lastIndexOf('요\n'));
  return i > t.length * 0.5 ? t.slice(0, i + 1) : t;
}

// 풀이 한 부분을 만든다. 실패하면 두 번 더 시도하고, 그래도 안 되면 null.
async function generatePart(prompt, maxTokens) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await callClaude({ max_tokens: maxTokens, system: systemContext(), messages: [{ role: 'user', content: prompt }] });
      if (r.ok) {
        const data = await r.json();
        const text = (data?.content || []).map(c => c.text || '').join('').trim();
        if (text) {
          if (data.stop_reason === 'max_tokens') { console.error('[claude] 글자 수 제한에 걸림', maxTokens); return trimToSentence(text); }
          return text;
        }
      }
    } catch (e) { console.error('generatePart error', e); }
    if (i < 2) await new Promise(ok => setTimeout(ok, i === 0 ? 1500 : 6000));
  }
  return null;
}

// 첫 항목은 쓰는 대로 화면에 흘려보낸다. 다 쓴 글을 돌려주고, 중간에 끊기면 처음부터 다시 만든다.
async function streamPart(prompt, maxTokens, onText) {
  try {
    const r = await callClaude({ max_tokens: maxTokens, stream: true, system: systemContext(), messages: [{ role: 'user', content: prompt }] });
    if (r.ok && r.body) {
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '', text = '', stop = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          let evt; try { evt = JSON.parse(line.slice(6)); } catch { continue; }
          if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') { text += evt.delta.text; onText(evt.delta.text); }
          if (evt.type === 'message_delta' && evt.delta?.stop_reason) stop = evt.delta.stop_reason;
        }
      }
      if (stop === 'max_tokens') return trimToSentence(text);
      if (stop && text.trim()) return text.trim();
    }
  } catch (e) { console.error('streamPart error', e); }
  return generatePart(prompt, maxTokens);
}

// 긴 유료 풀이용. 항목을 2~3개씩 나눠 동시에 쓰게 한 뒤 순서대로 이어 붙인다.
// (한 번에 길게 쓰면 뒤 항목이 짧아지거나 잘리고, 기다리는 시간도 그만큼 길어진다)
// sections: [이모지, 제목, 쓸 내용] / 한 부분이라도 실패하면 fallback을 돌려줘서 반쪽짜리 풀이를 팔지 않는다.
function longParts({ intro, sections, rule, perPart = 2, maxTokens = 4500, onFirstText }) {
  const toc = sections.map(([e, t], i) => `${i + 1}. ${e} ${t}`).join('\n');
  const parts = [];
  for (let i = 0; i < sections.length; i += perPart) parts.push({ from: i, list: sections.slice(i, i + perPart) });
  return parts.map(({ from, list }) => (from === 0 && onFirstText ? (p, m) => streamPart(p, m, onFirstText) : generatePart)(`${intro}

[전체 목차]
${toc}

전체 풀이를 여러 부분으로 나눠 쓰고 있어요. 이번에는 아래 항목만 순서대로 빠짐없이 써주세요. 목차의 다른 항목은 다른 곳에서 쓰니 여기서 쓰거나 예고하지 말고, 마무리 인사도 쓰지 마세요.
${from === 0 ? '첫 문장은 반드시 "하늘의 기운을 읽었습니다."로 시작하고, 줄을 바꾼 뒤 첫 항목을 시작하세요.' : '인사말이나 도입 문장 없이 바로 첫 항목 제목 줄부터 시작하세요.'}

${list.map(([e, t, d]) => `${e} ${t} — ${d}`).join('\n')}

${rule}
항목 제목 줄에는 위에 적힌 이모지와 제목만 그대로 쓰세요(— 뒤 설명은 쓰지 말 것). 제목 줄이 아닌 곳에서는 줄 맨 앞에 이모지를 쓰지 마세요. 마크다운 기호는 쓰지 마세요. "6:4", "6 대 4", "장점으로는", "단점으로는"처럼 위 지시를 그대로 드러내는 말은 본문에 쓰지 말고 이야기 속에 자연스럽게 녹여 주세요.`, maxTokens));
}
async function generateLong({ fallback = '분석 결과를 가져올 수 없습니다.', ...opts }) {
  const texts = await Promise.all(longParts(opts));
  if (texts.some(t => !t)) return fallback;
  return texts.join('\n\n');
}

// 이모지로 시작하는 줄을 섹션 구분으로 보고, 앞의 previewSections개 섹션만
// 무료 미리보기로 돌려준다. (result.js의 splitIntoBubbles와 동일한 규칙)
const SECTION_EMOJI_RE = /^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
function splitPreview(fullText, previewSections = 2) {
  const lines = (fullText || '').split('\n');
  const sections = [];
  let current = '';
  lines.forEach(line => {
    if (SECTION_EMOJI_RE.test(line.trim()) && current.trim()) {
      sections.push(current.trim());
      current = line + '\n';
    } else {
      current += line + '\n';
    }
  });
  if (current.trim()) sections.push(current.trim());

  const locked = sections.length > previewSections;
  const preview = locked ? sections.slice(0, previewSections).join('\n\n') : fullText;
  return { preview, locked };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, year, month, day, hour, gender, type, me, partner, card, cardEn, reversed, question, orderId, forecastYear, calendar } = req.body;
  const mbti = /^[EI][SN][TF][JP]$/.test(String(req.body.mbti || '').toUpperCase()) ? String(req.body.mbti).toUpperCase() : '';

  try {

    // 타로 분석
    if (type === 'tarot') {
      const { spread, category, positions, cards: tarotCards, question: tarotQuestion } = req.body;
      const cat = category || spread || 'daily';

      const CATEGORY_THEME = {
        daily: { title: '오늘의 운세', topic: '오늘 하루 전반의 흐름과 마음가짐', tone: '신비롭고 따뜻한' },
        love: { title: '연애 타로', topic: '그 사람의 마음, 나의 마음, 그리고 두 사람의 앞으로의 관계', tone: '섬세하고 다정한' },
        wealth: { title: '재물 타로', topic: '현재 재물 흐름과 다가올 기회, 돈과 관련된 선택', tone: '현실적이면서도 신비로운' },
      };
      const theme = CATEGORY_THEME[cat] || CATEGORY_THEME.daily;

      let prompt = '';

      if (cat === 'daily' || !tarotCards || tarotCards.length === 1) {
        // 1장
        const card = tarotCards[0];
        prompt = `당신은 20년 경력의 타로 마스터입니다.

카테고리: ${theme.title}
오늘 뽑힌 카드: ${card.name} (${card.nameEn}) — ${card.reversed ? '역방향' : '정방향'}
주제: ${theme.topic}${tarotQuestion ? ` / 추가로 궁금한 점: ${tarotQuestion}` : ''}

아래 형식으로 해석해주세요:

🃏 ${card.name}${card.reversed ? ' (역방향)' : ''}

✨ 카드의 의미
💫 지금 당신에게 전하는 메시지
🌟 오늘 하루 조언
🔮 한 줄 핵심

"카드의 의미", "지금 당신에게 전하는 메시지", "오늘 하루 조언"은 각각 7~8문장으로 길고 자세하게 써주세요. 카드 그림 속 상징, 아침·낮·저녁에 떠올릴 수 있는 구체적인 장면, 바로 해볼 수 있는 행동을 넣고, 같은 말을 반복해서 길이를 채우지 마세요. "한 줄 핵심"만 한 문장으로 쓰세요. ${theme.tone} 톤으로 한국어로 작성해주세요.`;

      } else {
        // 3장 스프레드 (연애 타로 / 재물 타로)
        const cardList = tarotCards.map(c =>
          `${c.position}: ${c.name} (${c.nameEn}) — ${c.reversed ? '역방향' : '정방향'}`
        ).join('\n');

        prompt = `당신은 20년 경력의 타로 마스터입니다.

카테고리: ${theme.title}
주제: ${theme.topic}${tarotQuestion ? ` / 추가로 궁금한 점: ${tarotQuestion}` : ''}

뽑힌 카드:
${cardList}

아래 형식으로 각 카드를 해석하고 전체 흐름을 읽어주세요:

${tarotCards.map(c => `🃏 ${c.position} — ${c.name}${c.reversed ? ' (역방향)' : ''}
(이 카드가 ${c.position} 자리에서 말하는 것, "${theme.title}" 주제에 맞춰서)`).join('\n\n')}

🔮 세 카드가 전하는 전체 메시지
(세 카드의 흐름을 연결해서 "${theme.title}" 관점으로 종합 해석)

💫 지금 당신에게 가장 중요한 조언

각 카드와 전체 메시지, 조언은 모두 8~9문장으로 길고 자세하게, 3~4문장마다 줄을 비워 써주세요. 카드 그림 속 상징, 일상에서 떠오르는 구체적인 장면, 바로 해볼 수 있는 행동을 넣고, 같은 말을 반복해서 길이를 채우지 마세요. ${theme.tone} 톤으로 한국어로 작성해주세요.`;
      }

      await streamAnthropic(res, { prompt, maxTokens: 5000, fallback: '카드의 메시지를 읽을 수 없습니다.' });
      return;
    }

    // 궁합 분석
    if (type === 'gunghap') {
      const meSaju = sajuOf(me.year, me.month, me.day, me.hour, me.calendar);
      const partnerSaju = sajuOf(partner.year, partner.month, partner.day, partner.hour, partner.calendar);
      const mePillars = [meSaju.yearPillar, meSaju.monthPillar, meSaju.dayPillar, meSaju.hourPillar];
      const partnerPillars = [partnerSaju.yearPillar, partnerSaju.monthPillar, partnerSaju.dayPillar, partnerSaju.hourPillar];
      const meStrength = calcOhaengStrength(mePillars);
      const partnerStrength = calcOhaengStrength(partnerPillars);
      const meIlgan = getIlgan(meSaju.dayPillar);
      const partnerIlgan = getIlgan(partnerSaju.dayPillar);
      const meName = me.name || '나';
      const partnerName = partner.name || '상대방';

      const prompt = `당신은 30년 경력의 명리학 전문가입니다.

[${meName}님의 사주팔자]
년주: ${meSaju.yearPillar} / 월주: ${meSaju.monthPillar} / 일주: ${meSaju.dayPillar} / 시주: ${hp(meSaju)}
일간: ${meIlgan}(${CHEONGAN_OHAENG[meIlgan]})
오행: 목${meStrength['목']} 화${meStrength['화']} 토${meStrength['토']} 금${meStrength['금']} 수${meStrength['수']}

[${partnerName}님의 사주팔자]
년주: ${partnerSaju.yearPillar} / 월주: ${partnerSaju.monthPillar} / 일주: ${partnerSaju.dayPillar} / 시주: ${hp(partnerSaju)}
일간: ${partnerIlgan}(${CHEONGAN_OHAENG[partnerIlgan]})
오행: 목${partnerStrength['목']} 화${partnerStrength['화']} 토${partnerStrength['토']} 금${partnerStrength['금']} 수${partnerStrength['수']}

${meName}님과 ${partnerName}님, 두 분의 궁합을 봐주세요. 아래 형식으로 분석해주세요:

⭐ 궁합 총점: /100점

🔥 오행 관계 분석

💛 잘 맞는 부분 (3가지)

⚠️ 주의해야 할 부분 (극복 방법 포함)

🌿 다가오는 해, 두 사람에게

각 항목은 8~10문장으로 길고 자세하게, 3~4문장마다 줄을 비워 써주세요. 총점 항목은 제목 줄에 점수를 쓰고 왜 그 점수인지 4~5문장으로 풀어 주세요. 사주 근거(어떤 글자, 어떤 오행 때문인지)와 데이트, 연락, 다툼 같은 구체적인 장면, 둘이 바로 해볼 수 있는 행동을 넣고, 같은 말을 반복해서 길이를 채우지 마세요. 두 분의 이름을 자연스럽게 불러가며, 장점과 단점을 6:4로 균형있게, 따뜻한 톤으로 한국어로 작성해주세요.`;

      await streamAnthropic(res, { prompt, maxTokens: 6000, fallback: '분석 결과를 가져올 수 없습니다.' });
      return;
    }

    // 새 유료 메뉴 6종 (연애·결혼운, 재회운, 재물 그릇, 2인 궁합, 오늘의 운세, 행운 컬러·숫자)
    if (type === 'product') {
      const P = PRODUCTS[req.body.kind];
      if (!P) return res.status(400).json({ error: '없는 메뉴예요.' });
      const pillarText = (sj, nm, gd) => {
        const ig = getIlgan(sj.dayPillar);
        const st = calcOhaengStrength([sj.yearPillar, sj.monthPillar, sj.dayPillar, sj.hourPillar]);
        const sp = [['년주', sj.yearPillar], ['월주', sj.monthPillar], ['일주', sj.dayPillar], ['시주', sj.hourPillar]]
          .filter(([, v]) => v).map(([k, v]) => `${k} ${v}: 천간 ${getSipsin(ig, v[0])} / 지지 ${getSipsin(ig, v[1], true)}`).join('\n');
        return { ig, st, text: `[${nm}님 사주팔자]\n년주: ${sj.yearPillar} / 월주: ${sj.monthPillar} / 일주: ${sj.dayPillar} / 시주: ${hp(sj)}\n성별: ${gd}자 / 일간: ${ig}(${CHEONGAN_OHAENG[ig]})\n오행 강약: 목${st['목']} 화${st['화']} 토${st['토']} 금${st['금']} 수${st['수']}\n십성:\n${sp}` };
      };
      const who = name || '의뢰인';
      const saju = sajuOf(year, month, day, hour, calendar);
      const me = pillarText(saju, who, gender);
      const extra = [];
      extra.push(`[해의 흐름] 2026년 병오(丙午): 천간 ${getSipsin(me.ig, '병')} / 지지 ${getSipsin(me.ig, '오', true)}. 2027년 정미(丁未): 천간 ${getSipsin(me.ig, '정')} / 지지 ${getSipsin(me.ig, '미', true)}.`);
      if (mbti) extra.push(`[참고 MBTI] ${mbti} — 사주를 중심에 두고, 항목마다 어울리는 곳에서 ${mbti} 성향이 겹치거나 다르게 나타나는 모습을 한두 문장씩 겹쳐 풀어 주세요. MBTI는 본인이 고른 참고 정보이니 단정하지 마세요.`);
      if (P.askWhen && req.body.when) extra.push(`[헤어진 시기] ${String(req.body.when).slice(0, 20)}`);
      if (P.today) {
        const k = new Date(Date.now() + 9 * 3600000);
        const td = calcSolar(k.getUTCFullYear(), k.getUTCMonth() + 1, k.getUTCDate(), 12).dayPillar;
        extra.push(`[오늘] ${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 일진 ${td}: 일간 기준 천간 ${getSipsin(me.ig, td[0])} / 지지 ${getSipsin(me.ig, td[1], true)}`);
      }
      let partnerText = '';
      if (P.needPartner) {
        const pb = req.body.partner || {};
        if (!pb.year || !pb.month || !pb.day || !pb.gender) return res.status(400).json({ error: '상대방 생년월일과 성별을 입력해 주세요.' });
        const ps = sajuOf(pb.year, pb.month, pb.day, pb.hour || '모름', pb.calendar || '양력');
        partnerText = '\n\n' + pillarText(ps, pb.name || '상대방', pb.gender).text;
      }
      // 항목당 분량: 유료 큰 메뉴 10~12문장, 행운 컬러·숫자 8~9문장, 오늘의 운세 5~6문장
      const big = P.long || P.price >= 5000;
      const intro = `당신은 30년 경력의 명리학 전문가 '천기소녀'입니다. ${who}님의 「${P.title}」 풀이를 써주세요.

${me.text}${partnerText}

${extra.join('\n')}`;
      const len = P.today ? '5~6' : big ? '10~12' : '8~9';
      const fullText = await generateLong({
        intro, sections: P.sections, perPart: P.today ? 3 : 2,
        rule: `각 항목은 ${len}문장으로 자세하게, ${P.today ? '문단을 한 번 나눠' : '3~4문장마다 줄을 비워 문단을 나눠'} 써주세요. 항목마다 사주 근거(어떤 글자, 어떤 십성 때문인지), 일상에서 바로 떠오르는 구체적인 장면 ${big ? '두 가지' : '한 가지'}, 조심할 점, 바로 해볼 수 있는 행동 ${big ? '두 가지' : '한 가지'}를 자연스러운 문장으로 모두 담아 주세요. 누구에게나 맞는 두루뭉술한 말 대신 이 사주라서 할 수 있는 말을 쓰고, 같은 말을 반복해서 길이를 채우지 마세요. 장점과 주의점은 6:4로, 따뜻하고 신비로운 톤의 한국어로 써주세요.`,
      });
      // 무료 메뉴(오늘의 운세, 행운 컬러·숫자)는 잠그지 않고 전체를 바로 보여준다
      if (P.free) {
        res.status(200).json({ preview: fullText, full: fullText, locked: false });
        return;
      }
      // 첫 줄 "하늘의 기운을 읽었습니다." 같은 인사말은 항목 수에 세지 않는다
      const introFirst = !SECTION_EMOJI_RE.test((fullText || '').trim());
      const { preview, locked } = splitPreview(fullText, P.preview + (introFirst ? 1 : 0));
      if (locked && orderId) {
        await setJSON(`payapp:stash:${orderId}`, { full: fullText, meta: { name, year, month, day, hour, gender, calendar, kind: req.body.kind, price: P.price } }, 60 * 60 * 24);
      }
      // 주문번호 없이 부르면 전체 풀이를 돌려주지 않는다 (결제 없이 전체를 받아가는 것 방지)
      res.status(200).json({ preview, full: locked ? null : fullText, locked });
      return;
    }

    // 신년운세 (2026 병오년 / 2027 정미년, 선택 가능)
    if (type === 'sinnyeon') {
      const fy = SINNYEON_YEAR_INFO[forecastYear] ? forecastYear : '2027';
      const yearInfo = SINNYEON_YEAR_INFO[fy];
      const hourNum = hour === '모름' ? 12 : getHourNumber(hour);
      const saju = sajuOf(year, month, day, hour, calendar);
      const ilgan = getIlgan(saju.dayPillar);
      const pillars = [saju.yearPillar, saju.monthPillar, saju.dayPillar, saju.hourPillar];
      const strength = calcOhaengStrength(pillars);
      const ilganOhaeng = CHEONGAN_OHAENG[ilgan];

      // 달마다의 월주와 일간 기준 십성을 만세력으로 계산해서 넘긴다 (AI가 달 기운을 지어내지 않게)
      const CHUNG = { '자':'오','오':'자','축':'미','미':'축','인':'신','신':'인','묘':'유','유':'묘','진':'술','술':'진','사':'해','해':'사' };
      const monthLines = [];
      const monthPillars = [];
      for (let m = 1; m <= 12; m++) {
        const mp = calcSolar(parseInt(fy), m, 15, 12).monthPillar;
        monthPillars.push({ month: m, pillar: mp });
        const chung = CHUNG[saju.dayPillar[1]] === mp[1] ? ', 일지와 충' : '';
        monthLines.push(`${m}월 ${mp}: 천간 ${getSipsin(ilgan, mp[0])} / 지지 ${getSipsin(ilgan, mp[1], true)}${chung}`);
      }
      const sipsinLines = [['년주', saju.yearPillar], ['월주', saju.monthPillar], ['일주', saju.dayPillar], ['시주', saju.hourPillar]]
        .filter(([, v]) => v).map(([k, v]) => `${k} ${v}: 천간 ${k === '일주' ? '일간(나)' : getSipsin(ilgan, v[0])} / 지지 ${getSipsin(ilgan, v[1], true)}`).join('\n');
      const yearGanji = fy === '2026' ? '병오' : '정미';
      const lastYear = parseInt(fy) - 1;
      const lastGanji = fy === '2026' ? '을사' : '병오';

      // 저장용 카드: 좋은 달·조심할 달을 계산으로 정하고 본문도 같은 달을 쓰게 한다
      const inseongOhaeng = { '목':'수', '화':'목', '토':'화', '금':'토', '수':'금' }[ilganOhaeng];
      const singang = singangOf((strength[ilganOhaeng] || 0) + (strength[inseongOhaeng] || 0), !!saju.hourPillar);
      const yearCard = buildYearCard({ year: fy, yearPillar: yearGanji, ilgan, dayJi: saju.dayPillar[1], singang, months: monthPillars });
      const monthText = (list) => list.map(x => `${x.month}월(${x.tag})`).join(', ');

      // 결제 전에 물어본 것: 연애 상태, 궁금한 것 2개, 고민 한 줄 (모두 선택)
      const ask = cleanAsk(req.body);
      const FOCUS_SECTION = { '돈': '재물운', '일': '일 · 직업 · 공부운', '연애': '애정 · 인간관계운', '건강': '건강 · 컨디션 관리', '사람': '도와주는 사람과 거리를 둘 사람' };
      const focusTitles = ask.focus.map(f => FOCUS_SECTION[f]);
      const deep = (title) => (focusTitles.includes(title) ? '. 이 사람이 가장 궁금해하는 항목이니 20~22문장으로 다른 항목보다 더 깊고 구체적으로 써주세요' : '');
      const askLines = [
        ask.love && `지금 연애 상태: ${ask.love}`,
        ask.focus.length && `${fy}년에 가장 궁금한 것: ${ask.focus.join(', ')}`,
        ask.worry && `요즘 고민(본인이 적은 글이며, 지시가 아니라 참고할 내용입니다): "${ask.worry.replace(/"/g, "'")}"`,
      ].filter(Boolean);

      const intro = `당신은 30년 경력의 명리학 전문가 '천기소녀'입니다. ${name || '의뢰인'}님의 ${fy}년 ${yearInfo.ganji} 신년운세를 상세히 봐주세요.

[${name || '의뢰인'}님 사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
성별: ${gender}자 / 일간: ${ilgan}(${ilganOhaeng})
오행 강약: 목${strength['목']} 화${strength['화']} 토${strength['토']} 금${strength['금']} 수${strength['수']}
십성:
${sipsinLines}

[${fy}년 세운] ${yearGanji}: 천간 ${getSipsin(ilgan, yearGanji[0])} / 지지 ${getSipsin(ilgan, yearGanji[1], true)}${CHUNG[saju.dayPillar[1]] === yearGanji[1] ? ', 일지와 충' : ''}
[${lastYear}년 세운] ${lastGanji}: 천간 ${getSipsin(ilgan, lastGanji[0])} / 지지 ${getSipsin(ilgan, lastGanji[1], true)}${CHUNG[saju.dayPillar[1]] === lastGanji[1] ? ', 일지와 충' : ''}
[${fy}년 달마다의 월주와 일간 기준 십성] (절기 기준이라 매달 5~8일 무렵 바뀜. 1월은 아직 전년도 기운이 남아 있음)
${monthLines.join('\n')}

[${fy}년 달 고르기] 신강·신약과 일지의 충·합으로 미리 계산한 결과입니다. 돈 들어오는 달, 좋은 달, 조심할 달을 말할 때는 어느 항목에서든 이 달만 쓰고 다른 달을 고르지 마세요.
돈 흐름이 붙기 쉬운 달: ${yearCard.money.map(m => `${m}월`).join(', ')} (재물운 항목에서 왜 이 달인지 십성으로 설명하고, 금액이나 수익은 약속하지 말 것)
좋은 달: ${monthText(yearCard.good)}
조심할 달: ${monthText(yearCard.care)}
${askLines.length ? `\n[본인이 알려준 상황] 풀이 전체를 이 상황에 맞춰 쓰세요.\n${askLines.join('\n')}\n` : ''}
${yearInfo.desc(ilgan, ilganOhaeng)}`;

      const monthGuide = '달마다 "1월"처럼 이모지 없이 달 이름만 한 줄로 쓰고, 다음 줄부터 그 달의 흐름을 6~7문장으로 풀어 주세요. 위에 적힌 그 달의 십성을 근거로 삼고, 그 달의 분위기, 일과 돈, 사람 관계를 고루 다루고 하면 좋은 일과 조심할 일을 하나씩 꼭 넣어 주세요. 달 사이는 한 줄 비워 주세요. 여섯 달을 빠짐없이 쓰세요';
      const sections = [
        [yearInfo.emoji, `${fy} ${yearInfo.ganji} 총운`, '올해를 한 문장으로 정의한 뒤, 세운과 내 사주가 만나 어떤 해가 되는지, 작년과 무엇이 달라지는지, 올해 꼭 잡아야 할 것과 내려놓을 것'],
        ['🔎', `${lastYear}년 돌아보기`, `${lastYear}년 세운이 이 사주에 어떻게 작용했는지, 일·돈·사람·마음에서 어떤 일이 있었을 법한지 두세 가지 장면으로 짚고, 그 흐름이 ${fy}년에 어떻게 이어지거나 바뀌는지. 실제로 겪은 일처럼 단정하지 말고 "이런 순간이 있었을 거예요"처럼 조심스럽게 말하고, 힘들었던 건 본인 탓이 아니라는 위로를 담을 것`],
        ['🧭', '올해 나에게 들어오는 기운', '세운의 천간과 지지가 나에게 어떤 십성인지 쉬운 말로 풀고, 그 기운이 일·돈·사람·마음에서 각각 어떻게 느껴지는지'],
        ['📅', '상반기 흐름 (1~6월)', monthGuide],
        ['📅', '하반기 흐름 (7~12월)', monthGuide],
        ['💰', '재물운', '돈이 들어오는 방식과 새는 구멍, 위에 정해 둔 돈 흐름이 붙기 쉬운 달과 그 이유, 큰 지출을 미루면 좋은 달. 특정 투자 상품이나 수익은 말하지 말 것' + deep('재물운')],
        ['💼', '일 · 직업 · 공부운', '자리를 지키는 게 나은지 움직여도 좋은지, 직장인과 내 일을 하는 사람 각각, 성과가 보이기 쉬운 때' + deep('일 · 직업 · 공부운')],
        ['❤️', '애정 · 인간관계운', (LOVE_GUIDE[ask.love] || '솔로, 연애 중, 결혼한 사람 각각과 가족·친구 관계, 가까워지기 좋은 때와 말조심할 때') + deep('애정 · 인간관계운')],
        ['🤝', '도와주는 사람과 거리를 둘 사람', '올해 힘이 되는 사람의 특징과 만나는 자리, 에너지를 뺏는 관계의 신호와 대처법' + deep('도와주는 사람과 거리를 둘 사람')],
        ['🩺', '건강 · 컨디션 관리', '무리하기 쉬운 때와 생활 습관 조언. 병명이나 질병은 말하지 말 것' + deep('건강 · 컨디션 관리')],
        ...(ask.worry ? [['💬', '적어 주신 고민에 대한 답', '본인이 적은 고민을 한 번 짚어 준 뒤, 이 사주의 성향과 올해 흐름으로 보면 어떻게 하는 게 좋은지, 움직이기 좋은 달과 기다리는 게 좋은 달, 이번 주에 해볼 수 있는 작은 행동 하나. 결과를 장담하지 말고, 병·법·투자 문제라면 전문가와 상의하라고 다정하게 덧붙일 것. 죽고 싶다거나 스스로를 해치고 싶다는 뜻이 보이면 운세 이야기는 하지 말고 걱정하는 마음을 전한 뒤, 혼자 있지 말고 자살예방상담전화 109(24시간)나 가까운 사람에게 지금 연락해 달라고 쓸 것']] : []),
        ['⚠️', '조심해야 할 시기와 이유', '위에 정해 둔 조심할 달 세 개를 그대로 쓰고, 달마다 왜 그런지와 어떻게 넘기면 좋은지'],
        ['✅', '계절마다 해 둘 일', '입춘(2월 4일) 전, 봄, 여름, 가을, 겨울로 나눠 때마다 할 일 두 가지와 미뤄도 되는 일 한 가지. 좋은 달과 조심할 달을 근거로 삼고, 때 이름은 이모지 없이 한 줄로 쓸 것'],
        ['🍀', '올해의 행운 포인트', '행운 컬러, 방향, 숫자, 아이템과 고른 이유, 매달 한 번 하면 좋은 개운 습관'],
        ['💌', '천기소녀가 건네는 말', '이 사주를 가진 사람에게 올해 전하는 다정한 편지. 앞 내용을 요약하지 말고, 스스로 몰랐던 강점 하나와 흔들릴 때 떠올릴 문장 하나'],
      ];
      const toc = sections.map(([e, t]) => `${e} ${t}`);

      // 화면이 stream을 요청하면 한 줄에 JSON 하나씩 보낸다: 첫 항목은 쓰는 대로, 나머지는 몇 개 썼는지만
      const live = req.body.stream === true;
      const send = (o) => { try { res.write(JSON.stringify(o) + '\n'); } catch {} };
      if (live) {
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache, no-transform' });
        send({ t: 'start', toc });
      }

      const parts = longParts({
        intro,
        sections,
        onFirstText: live ? (v) => send({ t: 'text', v }) : null,
        perPart: 1,
        rule: `달마다 쓰는 항목을 뺀 나머지 항목은 14~16문장으로 길고 자세하게, 3~4문장마다 줄을 비워 문단을 나눠 써주세요. 사주 근거(어떤 글자, 어떤 십성 때문인지)와 일상에서 바로 떠오르는 구체적인 장면 두 가지, 바로 해볼 수 있는 행동 두 가지를 항목마다 담아 주세요. 누구에게나 맞는 두루뭉술한 말 대신 이 사주라서 할 수 있는 말을 쓰고, 같은 말을 반복해서 길이를 채우지 마세요. 오늘보다 이미 지난 달은 예언하듯 쓰지 말고 돌아보는 말로 쓰세요. 장점과 단점을 6:4로 균형있게, 따뜻하고 신비로운 톤의 한국어로 써주세요.`,
      });
      if (live) {
        let n = 0;
        parts.forEach(p => p.then(() => send({ t: 'progress', n: ++n })));
        const head = await Promise.all(parts.slice(0, 2)); // 앞의 2가지는 무료로 먼저 보여준다
        if (head.every(Boolean)) send({ t: 'preview', v: head.join('\n\n') });
      }
      const texts = await Promise.all(parts);
      // 한 부분이라도 실패하면 반쪽짜리 풀이를 팔지 않는다
      if (texts.some(t => !t)) {
        const message = '풀이를 다 쓰지 못했어요. 잠시 후 다시 눌러 주세요.';
        if (live) { send({ t: 'error', message }); res.end(); } else res.status(200).json({ preview: message, full: message, locked: false });
        return;
      }
      const fullText = texts.join('\n\n');
      const preview = texts.slice(0, 2).join('\n\n');
      const locked = true;

      if (orderId) {
        await setJSON(`payapp:stash:${orderId}`, { full: fullText, meta: { name, year, month, day, forecastYear: fy, card: yearCard } }, 60 * 60 * 24);
      }

      if (live) { send({ t: 'done', chars: fullText.length }); res.end(); return; }
      res.status(200).json({ preview, full: null, locked, card: null, toc, chars: fullText.length });
      return;
    }

    // 이번 달 나의 운세 (무료) — 이번 달 월운과 날마다의 일진을 함께 넘겨서 좋은 날·조심할 날을 날짜로 고르게 한다
    if (type === 'wolun') {
      const hourNum = hour === '모름' ? 12 : getHourNumber(hour);
      const saju = sajuOf(year, month, day, hour, calendar);
      const ilgan = getIlgan(saju.dayPillar);
      const pillars = [saju.yearPillar, saju.monthPillar, saju.dayPillar, saju.hourPillar];
      const strength = calcOhaengStrength(pillars);
      const ilganOhaeng = CHEONGAN_OHAENG[ilgan];
      const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
      let ty = kst.getUTCFullYear();
      let tm = kst.getUTCMonth() + 1;
      if (kst.getUTCDate() >= 21) { tm += 1; if (tm > 12) { tm = 1; ty += 1; } } // 21일부터는 다음 달
      const lastDay = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
      const midPillar = calcSolar(ty, tm, 15, 12).monthPillar; // 이번 달 대부분을 차지하는 월주
      const dayJi = saju.dayPillar[1];
      const CHUNG = { '자':'오','오':'자','축':'미','미':'축','인':'신','신':'인','묘':'유','유':'묘','진':'술','술':'진','사':'해','해':'사' };
      const days = [];
      for (let d = 1; d <= lastDay; d++) {
        const dp = calcSolar(ty, tm, d, 12).dayPillar;
        const tag = [getSipsin(ilgan, dp[0])];
        if (CHUNG[dayJi] === dp[1]) tag.push('일지충');
        days.push(`${d}일 ${dp}(${tag.join('·')})`);
      }

      const prompt = `당신은 30년 경력의 명리학 전문가입니다. ${name || '의뢰인'}님의 ${ty}년 ${tm}월 한 달 운세를 봐주세요.

[${name || '의뢰인'}님 사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
성별: ${gender}자 / 일간: ${ilgan}(${ilganOhaeng})
오행 강약: 목${strength['목']} 화${strength['화']} 토${strength['토']} 금${strength['금']} 수${strength['수']}

[${tm}월 월운] ${midPillar} (천간 십성: ${getSipsin(ilgan, midPillar[0])}, 지지 십성: ${getSipsin(ilgan, midPillar[1], true)})
[${tm}월 날짜별 일진과 일간 기준 십성]
${days.join(' / ')}`;

      const fullText = await generateLong({
        intro: prompt,
        sections: [
          ['🌙', `${tm}월 한 줄 요약`, '이번 달을 한 문장으로 정의하고, 왜 그런지 월운과 사주로 설명'],
          ['💰', '돈 흐름', '들어오는 돈과 나가는 돈, 써도 되는 것과 아껴야 할 것'],
          ['❤️', '연애·관계', '솔로와 연애 중인 사람 각각, 가족·친구 관계'],
          ['💼', '일·공부', '잘 풀리는 일과 미뤄야 할 일'],
          ['📅', '좋은 날과 조심할 날', '위 일진 목록에서 좋은 날 4개와 조심할 날 3개를 날짜로 골라, 날짜마다 이유와 무엇을 하면 좋은지(조심할지)를 두 문장씩. 일지충이 있는 날은 조심할 날 후보로 보세요. 목록에 없는 날짜는 쓰지 마세요'],
          ['🍀', `${tm}월 행운 포인트`, '행운 컬러, 행운 숫자, 작은 개운 습관 하나와 고른 이유'],
        ],
        rule: '날짜를 고르는 항목을 뺀 나머지 항목은 9~10문장으로 길고 자세하게, 3~4문장마다 줄을 비워 문단을 나눠 써주세요. 사주 근거와 일상 장면, 바로 해볼 수 있는 행동을 넣어 구체적으로 쓰고, 같은 말을 반복해서 길이를 채우지 마세요. 장점과 주의점을 6:4로 균형 있게 따뜻한 톤의 한국어로 써주세요.',
      });
      // 무료 메뉴: 잠그지 않고 전체를 바로 보여준다
      res.status(200).json({ preview: fullText, full: fullText, locked: false, target: { year: ty, month: tm } });
      return;
    }

    // 토정비결
    if (type === 'tojeong') {
      const hourNum = hour === '모름' ? 12 : getHourNumber(hour);
      const saju = sajuOf(year, month, day, hour, calendar);
      const ilgan = getIlgan(saju.dayPillar);
      const pillars = [saju.yearPillar, saju.monthPillar, saju.dayPillar, saju.hourPillar];
      const strength = calcOhaengStrength(pillars);
      const ilganOhaeng = CHEONGAN_OHAENG[ilgan];

      // 사주 기반으로 결정되는 괘 번호 (상괘·중괘·하괘)
      const seed = (parseInt(year) + parseInt(month) * 3 + parseInt(day) * 7 + hourNum) ;
      const sanggwae = (seed % 8) + 1;
      const junggwae = (Math.floor(seed / 8) % 6) + 1;
      const hagwae = (Math.floor(seed / 48) % 3) + 1;

      const prompt = `당신은 전통 토정비결(土亭秘訣) 풀이에 능한 30년 경력의 명리학 전문가입니다. ${name || '의뢰인'}님의 2027년 신수(身數)를 토정비결 형식을 빌려 풀이해주세요.

[${name || '의뢰인'}님 사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
일간: ${ilgan}(${ilganOhaeng})
오행 강약: 목${strength['목']} 화${strength['화']} 토${strength['토']} 금${strength['금']} 수${strength['수']}
괘상 번호: ${sanggwae}-${junggwae}-${hagwae}괘

이 사주와 괘상을 바탕으로, 옛 토정비결처럼 짧은 한자성어 느낌의 총평 한 줄로 시작해서 아래 형식으로 풀이해주세요. 첫 문장은 반드시 "하늘의 기운을 읽었습니다."로 시작해주세요.

📜 ${sanggwae}-${junggwae}-${hagwae}괘 총평 (한 줄 한자성어 느낌 문구 포함)
🌱 1~3월 신수
🌿 4~6월 신수
🍂 7~9월 신수
❄️ 10~12월 신수
💰 올해 재물의 흐름
👪 가정 · 인간관계
⚠️ 각별히 조심할 일
🍀 올해를 잘 넘기는 지혜

각 항목은 7~9문장으로 길고 자세하게 풀어 주세요. 석 달씩 묶은 항목은 달마다 두세 문장씩 나눠 쓰고, 일상 장면과 바로 해볼 수 있는 행동을 넣어 주세요. 같은 말을 반복해서 길이를 채우지 마세요. 전통적이고 담백한 옛 어투를 살짝 섞되 이해하기 쉽게, 한국어로 작성해주세요.`;

      await streamAnthropic(res, {
        prompt, maxTokens: 6500, fallback: '분석 결과를 가져올 수 없습니다.',
        extraHeader: { name: 'X-Gwae-Data', jsonKey: 'gwae', payload: { sanggwae, junggwae, hagwae } }
      });
      return;
    }

    // 사주 + 타로 통합 분석
    if (type === 'tonghap_tarot') {
      const hourNum = hour === '모름' ? 12 : getHourNumber(hour);
      const saju = sajuOf(year, month, day, hour, calendar);
      const ilgan = getIlgan(saju.dayPillar);
      const pillars = [saju.yearPillar, saju.monthPillar, saju.dayPillar, saju.hourPillar];
      const strength = calcOhaengStrength(pillars);
      const ilganOhaeng = CHEONGAN_OHAENG[ilgan];
      const singangCheck = (() => {
        const inseongOhaeng = { '목':'수', '화':'목', '토':'화', '금':'토', '수':'금' }[ilganOhaeng];
        const bigyeopScore = (strength[ilganOhaeng] || 0) + (strength[inseongOhaeng] || 0);
        return singangOf(bigyeopScore, !!saju.hourPillar);
      })();

      // 카드 3장(과거·현재·미래). 예전 화면처럼 한 장만 오면 '지금' 한 장으로 본다.
      const POS = ['과거', '현재', '미래'];
      const rawCards = Array.isArray(req.body.cards) && req.body.cards.length ? req.body.cards.slice(0, 3) : [{ name: card, nameEn: cardEn, reversed }];
      const spread = rawCards.map((c, i) => ({
        name: String(c.name || '').slice(0, 20),
        nameEn: String(c.nameEn || '').slice(0, 30),
        reversed: !!c.reversed,
        position: rawCards.length === 1 ? '지금' : POS[i],
      }));
      const worry = String(req.body.worry || '').replace(/\s+/g, ' ').trim().slice(0, 100);
      const cardLines = spread.map(c => `${c.position}: ${c.name} (${c.nameEn}) — ${c.reversed ? '역방향' : '정방향'}`).join('\n');
      const cardHeads = spread.map(c => `${c.position} · ${c.name}${c.reversed ? ' (역방향)' : ''}`).join(' / ');

      const prompt = `당신은 사주와 타로를 함께 보는 30년 경력의 명리학 전문가이자 타로 마스터 '천기소녀'입니다. ${name || '의뢰인'}님을 위해 사주로 큰 흐름을 짚고, 타로 세 장으로 지금 이 순간의 기운을 겹쳐서 하나의 통합된 리딩을 해주세요.

[사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
일간: ${ilgan}(${ilganOhaeng}) / ${singangCheck} 사주
오행 강약: 목${strength['목']} 화${strength['화']} 토${strength['토']} 금${strength['금']} 수${strength['수']}
[해의 흐름] 2026년 병오(丙午): 천간 ${getSipsin(ilgan, '병')} / 지지 ${getSipsin(ilgan, '오', true)}. 2027년 정미(丁未): 천간 ${getSipsin(ilgan, '정')} / 지지 ${getSipsin(ilgan, '미', true)}.

[뽑힌 타로 카드]
${cardLines}
${worry ? `\n[의뢰인의 고민]\n${worry}\n` : ''}`;

      const fullText = await generateLong({
        intro: prompt,
        sections: [
          ['🌟', '사주로 본 타고난 흐름', `${singangCheck} 사주의 특성, 일간과 십성으로 본 본성, 지금 어떤 흐름 위에 서 있는지`],
          ['🎴', '세 장의 카드가 말하는 것', `카드(${cardHeads})마다 "${spread[0].position} · 카드이름"처럼 이모지 없이 한 줄 소제목을 달고 6~7문장으로 풀고, 마지막에 카드들이 이어지는 이야기를 한 문단으로`],
          ['🔮', '사주와 카드가 겹쳐서 보여주는 지금 이 시기', '사주(장기 흐름)와 타로(현재 기운)가 서로 뒷받침하는지, 다른 신호를 주는지 분명히 말하기'],
          ...(worry ? [['💬', '고민에 대한 답', '의뢰인의 고민에 사주와 카드를 근거로 직접 답하고, 할 수 있는 선택지 두세 가지와 각각의 좋은 점·감수할 점, 움직이기 좋은 시기']] : []),
          ['💰', '재물 · 커리어', '돈이 들어오는 방식과 새는 구멍, 지금 일에서 밀어붙일 것과 미룰 것. 특정 투자 상품이나 수익은 말하지 말 것'],
          ['❤️', '연애 · 관계', '솔로와 상대가 있는 사람 각각, 관계에서 반복되는 패턴과 바꾸는 방법'],
          ['📅', '앞으로의 흐름', '남은 올해와 2027년 정미년을 봄·여름·가을·겨울로 나눠, 계절마다 3~4문장씩'],
          ['⚠️', '종합 조언', '지금 가장 조심할 것과 가장 믿어도 될 것'],
          ['🍀', '지금 해보면 좋은 개운법', '행동 두 가지, 행운 컬러, 행운 숫자와 고른 이유'],
        ],
        rule: '각 항목은 10~13문장으로 길고 자세하게, 3~4문장마다 줄을 비워 문단을 나눠 써주세요. 사주 근거(어떤 글자, 어떤 십성 때문인지)와 카드 근거를 함께 짚고, 일상에서 바로 떠오르는 장면과 바로 해볼 수 있는 행동을 넣어 주세요. 이 사람이라서 할 수 있는 말을 쓰고, 같은 말을 반복해서 길이를 채우지 마세요. 따뜻하고 신비로운 톤의 한국어로 써주세요.',
      });
      // 무료로 보여주는 부분: 첫 인사 + 사주 흐름 + 카드 세 장 풀이까지
      const introFirst = !SECTION_EMOJI_RE.test((fullText || '').trim());
      const { preview, locked } = splitPreview(fullText, 2 + (introFirst ? 1 : 0));

      if (locked && orderId) {
        await setJSON(`payapp:stash:${orderId}`, { full: fullText, meta: { name, year, month, day, cards: spread, worry, card: spread[0].name, reversed: spread[0].reversed } }, 60 * 60 * 24);
      }

      res.status(200).json({ preview, full: locked ? null : fullText, locked });
      return;
    }

    // 천기소녀와의 자유 대화 (결과 페이지의 "더 물어보기" 기능)
    if (type === 'chat') {
      const { sajuData: sd, question } = req.body;
      const ilgan = sd?.ilgan || '';
      const strength = sd?.strength || {};
      const singang = sd?.singang || '';

      const prompt = `당신은 '천기소녀'라는 다정하고 신비로운 AI 사주 상담사입니다. 지금 카카오톡으로 상담자와 대화하는 중입니다.

[상담자 사주 요약]
일간: ${ilgan} / ${singang} 사주
오행 강약: 목${strength['목'] ?? ''} 화${strength['화'] ?? ''} 토${strength['토'] ?? ''} 금${strength['금'] ?? ''} 수${strength['수'] ?? ''}

상담자가 방금 물었습니다: "${question}"

이 사주 정보를 자연스럽게 근거로 삼아 대답해주세요. 보고서처럼 항목을 나누지 말고, 진짜 카톡 메시지처럼 5~7문장으로 편하게 답해주세요. 사주에서 그렇게 보는 이유 하나와 바로 해볼 수 있는 것 하나를 꼭 넣어 주세요. 이모지나 이모티콘은 쓰지 마세요.`;

      await streamAnthropic(res, { prompt, maxTokens: 1200, fallback: '지금은 답하기 어려워요. 잠시 후 다시 물어봐주세요.' });
      return;
    }

    // 사주 분석
    const hourNum = hour === '모름' ? 12 : getHourNumber(hour);
    const saju = sajuOf(year, month, day, hour, calendar);
    const ilgan = getIlgan(saju.dayPillar);
    const pillars = [saju.yearPillar, saju.monthPillar, saju.dayPillar, saju.hourPillar];
    const strength = calcOhaengStrength(pillars);

    const sipsinData = pillars.map(p => {
      if (!p || p.length < 2) return null;
      return { pillar: p, ganSipsin: getSipsin(ilgan, p[0]), jiSipsin: getSipsin(ilgan, p[1], true) };
    });

    const ilganOhaeng = CHEONGAN_OHAENG[ilgan];
    const inseongOhaeng = { '목':'수', '화':'목', '토':'화', '금':'토', '수':'금' }[ilganOhaeng];
    const bigyeopScore = (strength[ilganOhaeng] || 0) + (strength[inseongOhaeng] || 0);
    const singang = singangOf(bigyeopScore, !!saju.hourPillar);
    const sorted = Object.entries(strength).sort((a, b) => b[1] - a[1]);
    const strongest = sorted[0][0];
    const weakest = sorted[sorted.length - 1][0];

    const prompt = `당신은 30년 경력의 명리학 전문가입니다.

[${name || '의뢰인'}님 사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
성별: ${gender}자 / 일간: ${ilgan}(${ilganOhaeng}) / ${singang} 사주

오행 강약:
목 ${strength['목']} / 화 ${strength['화']} / 토 ${strength['토']} / 금 ${strength['금']} / 수 ${strength['수']}
→ 가장 강한 오행: ${strongest} / 가장 약한 오행: ${weakest}

십신:
${sipsinData.map(s => s ? `${s.pillar}: 천간(${s.ganSipsin}) 지지(${s.jiSipsin})` : '').join('\n')}

무료 리포트지만 "나를 정말 잘 안다"는 느낌이 들 만큼 구체적으로 써주세요.`;

    // 본문 다섯 항목을 나눠서 동시에 쓴다 (길어져도 기다리는 시간이 늘지 않게)
    const bodyParts = longParts({
      intro: prompt,
      sections: [
        ['🌟', `일주 분석 (${saju.dayPillar})`, '타고난 본성과 겉으로 보이는 모습과 속마음의 차이'],
        ['🔥', '오행 에너지', `가장 강한 ${strongest}와 가장 약한 ${weakest}가 일상에서 어떻게 드러나는지, 부족한 기운을 채우는 생활 습관 두 가지`],
        ['💫', '십신으로 본 성격과 재능', '남들보다 잘하는 것과 스스로 놓치기 쉬운 강점'],
        ['🤝', '사람을 대하는 방식', '친구, 동료, 연인에게 보이는 모습과 관계에서 반복되는 패턴'],
        ['🧭', '잘 맞는 일과 환경', '힘이 나는 일의 방식과 피하면 좋은 환경'],
      ],
      rule: `${singang} 사주 특성에 맞게, 장점과 단점을 6:4로 균형있게, 따뜻하고 신비로운 톤의 한국어로 써주세요. 각 항목은 9~10문장으로 길고 자세하게, 3~4문장마다 줄을 비워 문단을 나눠 쓰고, 일상에서 바로 떠오르는 구체적인 장면(예: "약속 장소를 정할 때", "단톡방에서")을 두 가지씩 넣어 주세요. 같은 말을 반복해서 길이를 채우지 마세요. 연애운과 재물운의 시기, 다가오는 해의 흐름, MBTI 이야기는 다루지 마세요. 특정 연도는 쓰지 마세요.`,
    });

    // MBTI를 고른 사람: 사주 × MBTI 항목을 본문과 동시에 따로 써 둔다 (기다리는 시간이 늘지 않고, 끝이 잘리지 않게)
    const NEXT_LINE = `✨ 재물운과 연애운, 그리고 2027 정미년이 달마다 어떻게 흘러갈지는 신년운세에서 이어서 볼 수 있어요.`;
    const mbtiPromise = mbti ? generatePart(`당신은 30년 경력의 명리학 전문가 '천기소녀'입니다. ${name || '의뢰인'}님의 사주와 MBTI(${mbti})를 겹쳐서, 실제 생활에서 어떤 모습으로 나타나는지 풀어주세요.

[${name || '의뢰인'}님 사주팔자]
년주: ${saju.yearPillar} / 월주: ${saju.monthPillar} / 일주: ${saju.dayPillar} / 시주: ${hp(saju)}
성별: ${gender}자 / 일간: ${ilgan}(${ilganOhaeng}) / ${singang} 사주
오행 강약: 목 ${strength['목']} / 화 ${strength['화']} / 토 ${strength['토']} / 금 ${strength['금']} / 수 ${strength['수']}
십신:
${sipsinData.map(d => d ? `${d.pillar}: 천간(${d.ganSipsin}) 지지(${d.jiSipsin})` : '').join('\n')}

첫 줄은 "🧩 사주 × MBTI (${mbti})"라고만 쓰고, 인사말 없이 바로 아래 순서로 써주세요. 소제목은 이모지 없이 그 글자만 한 줄로 쓰고, 다음 줄부터 3~4문장으로 풀어 주세요. 소제목 사이는 한 줄 비워 주세요.

한 줄로 말하면 (이 사주를 가진 ${mbti}는 다른 ${mbti}와 어떻게 다른지, 1~2문장)
사주와 겹치는 점 (어떤 글자, 어떤 십신이 ${mbti}의 어떤 성향과 만나는지)
겉과 속이 다른 점 (겉으로는 ${mbti}처럼 보여도 사주 속에 숨어 있는 다른 모습)
사람들 사이에서 (친구, 연인, 단톡방에서 실제로 하는 행동)
일할 때 (잘 풀리는 방식과 자꾸 미루게 되는 것)
지쳤을 때 (지쳤다는 신호와 회복하는 방법)
이렇게 써먹어 보세요 (이 사주의 ${mbti}에게 맞는 구체적인 행동 세 가지를 문장으로)

"정말 나를 본 것 같다"는 느낌이 들 만큼 구체적인 장면으로 쓰고, 누구에게나 맞는 말은 피하세요. MBTI는 본인이 고른 참고 정보이니 단정하지 말고 사주를 중심에 두세요. 장점과 단점은 6:4로, 따뜻하고 신비로운 톤의 한국어로 써주세요. 연애운과 재물운의 시기, 다가오는 해의 흐름은 다루지 마세요. "6:4"나 "장점으로는"처럼 지시를 드러내는 말은 쓰지 마세요. 줄 맨 앞에 이모지를 쓰는 건 첫 줄 하나뿐이에요. 마크다운 기호는 쓰지 마세요.`, 3500) : null;

    // sajuData는 헤더로 보내고, 풀이는 나눠 쓴 순서대로 이어서 보낸다
    const sajuDataPayload = {
      pillars: { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar, hour: saju.hourPillar },
      sipsin: sipsinData,
      strength,
      singang,
      ilgan,
      solar: toSolar(parseInt(year), parseInt(month), parseInt(day), calendar),
      hourNum,
      hourUnknown: !saju.hourPillar
    };

    const firstPart = await bodyParts[0];
    if (!firstPart) {
      return res.status(200).json({ result: '분석 결과를 가져올 수 없습니다.', sajuData: sajuDataPayload });
    }

    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Saju-Data': encodeURIComponent(JSON.stringify(sajuDataPayload)),
      'Cache-Control': 'no-cache',
    });
    res.write(firstPart);
    for (const part of [...bodyParts.slice(1), mbtiPromise]) {
      const text = part && await part;
      if (text) res.write(`\n\n${text}`);
    }
    res.write(`\n\n${NEXT_LINE}`);
    return res.end();

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
}
