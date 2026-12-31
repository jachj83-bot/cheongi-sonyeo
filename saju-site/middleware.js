import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

// 무료(첫 화면·무료 사주·궁합 점수·타로·토정비결·이번 달 운세·오늘의 운세·행운 컬러)와 신년운세는 로그인 없이 바로 쓰고,
// (신년운세는 앞의 2가지를 무료로 보여주고, 결제할 때만 로그인한다)
// 나머지 유료 상품 페이지(연애·재회·재물·2인 궁합·통합분석)만 로그인한 뒤 들어오게 한다.
// 결제한 풀이를 보관함에 확실히 남기려고. 카카오·구글 키가 베르셀에 없으면 아무것도 막지 않는다.
// lib/auth.js의 authSecret()과 같은 값을 만든다 (미들웨어는 Web Crypto만 쓸 수 있음)
async function authSecret() {
  if (process.env.NEXTAUTH_SECRET) return process.env.NEXTAUTH_SECRET;
  const t = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!t) return '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cheongi-auth:' + t));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const FREE_PATHS = ['/unse/today', '/unse/lucky'];

export async function middleware(req) {
  // 무료 메뉴는 로그인 없이 바로 본다
  if (FREE_PATHS.includes(req.nextUrl.pathname)) return NextResponse.next();
  const hasProvider = !!(process.env.KAKAO_CLIENT_ID || (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET));
  if (!hasProvider) return NextResponse.next();
  const secret = await authSecret();
  if (!secret) return NextResponse.next();

  const token = await getToken({ req, secret });
  if (token) return NextResponse.next();

  const url = req.nextUrl.clone();
  const back = req.nextUrl.pathname + req.nextUrl.search;
  url.pathname = '/login';
  url.search = back && back !== '/' ? `?callbackUrl=${encodeURIComponent(back)}` : '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/tonghap/:path*', '/unse/:path*'],
};
