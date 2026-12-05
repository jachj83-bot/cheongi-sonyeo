import { useRouter } from 'next/router';
import IgLanding from '../../lib/IgLanding';

// 릴스 주제별 화면: /ig/gunghap, /ig/tarot, /ig/sinnyeon (없는 주제면 기본 3개)
export default function IgTopicPage() {
  const { query } = useRouter();
  return <IgLanding topic={String(query.topic || 'default')} />;
}

IgTopicPage.bare = true;
