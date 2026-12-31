// 신년운세에서 결제 전에 물어보는 것 (화면과 서버가 같이 쓴다)
export const LOVE_STATUS = ['솔로', '썸', '연애 중', '결혼', '이별 후'];
export const FOCUS = ['돈', '일', '연애', '건강', '사람'];
export const WORRY_MAX = 100;

// 화면에서 온 값을 그대로 믿지 않고 정해진 값만 남긴다
export function cleanAsk({ love, focus, worry } = {}) {
  return {
    love: LOVE_STATUS.includes(love) ? love : '',
    focus: (Array.isArray(focus) ? focus : []).filter((f, i, a) => FOCUS.includes(f) && a.indexOf(f) === i).slice(0, 2),
    worry: String(worry || '').replace(/[\s<>`]+/g, ' ').trim().slice(0, WORRY_MAX),
  };
}

export const LOVE_GUIDE = {
  '솔로': '이 사람은 지금 솔로입니다. 솔로에게 맞춰 새 인연이 들어오기 쉬운 때와 만나는 자리, 가족·친구 관계를 쓰고, 연인이나 배우자가 있는 것처럼 쓰지 마세요',
  '썸': '이 사람은 지금 썸을 타는 중입니다. 관계가 가까워지기 좋은 때, 마음을 표현하는 방식, 서두르지 않는 게 좋은 때와 가족·친구 관계를 쓰세요. 상대의 실제 마음은 단정하지 마세요',
  '연애 중': '이 사람은 지금 연애 중입니다. 지금 연인과의 관계를 중심으로 깊어지기 좋은 때와 다툼을 줄이는 법, 가족·친구 관계를 쓰고, 새 인연을 만나라는 말은 쓰지 마세요',
  '결혼': '이 사람은 결혼했습니다. 배우자와의 관계, 집안일과 가족 관계를 중심으로 쓰고, 새 인연·소개팅·이성 만남 이야기는 절대 쓰지 마세요. 자녀가 있다고 단정하지 마세요',
  '이별 후': '이 사람은 최근 이별을 겪었습니다. 마음을 추스르는 흐름, 다시 관계를 시작하기 좋은 때, 가족·친구에게 기대는 법을 다정하게 쓰고, 재회나 상대의 마음은 단정하지 마세요',
};

// 고민 칸에 위험한 신호가 보이면 결제와 상관없이 도움 받을 곳을 먼저 보여준다
export const needsCare = (worry) => /죽고\s*싶|죽을래|자살|자해|극단적\s*선택|사라지고\s*싶|살기\s*싫/.test(String(worry || ''));
