// 결제하려고 로그인 화면에 다녀오는 동안 읽던 풀이를 잠깐 맡아 둔다.
// 이 브라우저 탭 안에만 두고, 한 번 꺼내면 지우고, 1시간이 지나면 버린다.
const KEEP_MS = 60 * 60 * 1000;

export function keepReading(key, data) {
  try { sessionStorage.setItem('keep:' + key, JSON.stringify({ at: Date.now(), data })); } catch {}
}

export function takeReading(key) {
  try {
    const raw = sessionStorage.getItem('keep:' + key);
    if (!raw) return null;
    sessionStorage.removeItem('keep:' + key);
    const { at, data } = JSON.parse(raw);
    return Date.now() - at < KEEP_MS ? data : null;
  } catch { return null; }
}
