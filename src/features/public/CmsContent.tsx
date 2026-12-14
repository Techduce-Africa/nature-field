import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { consoleApi, type PublicMedia, type PublicPost, type PublicPostSummary } from '../console/api';
import { BlocksView } from '../console/blocks';
import { FoundationApiError } from '../../services/foundationApi';

declare const __NF_CONNECTED__: boolean;

export const cmsEnabled = () => typeof __NF_CONNECTED__ !== 'undefined' && __NF_CONNECTED__;

export function useCmsPosts() {
  const [posts, setPosts] = useState<PublicPostSummary[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!cmsEnabled()) return;
    let active = true;
    consoleApi.publicPosts().then(r => { if (active) setPosts(r.posts); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  return { posts, error };
}

function setMeta(title: string, description: string) {
  document.title = `${title} | Nature Field`;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
  meta.content = description;
}

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ready'; post: PublicPost; media: PublicMedia[] };

export function useCmsPost(slug: string) {
  const [state, setState] = useState<State>(cmsEnabled() ? { status: 'loading' } : { status: 'missing' });
  useEffect(() => {
    if (!cmsEnabled()) return;
    let active = true;
    setState({ status: 'loading' });
    consoleApi.publicPost(slug).then(r => { if (active) setState({ status: 'ready', ...r }); })
      .catch(failure => { if (active) setState(failure instanceof FoundationApiError && failure.status === 404 ? { status: 'missing' } : { status: 'error' }); });
    return () => { active = false; };
  }, [slug]);
  useEffect(() => {
    if (state.status === 'ready') setMeta(state.post.seoTitle || state.post.title, state.post.seoDescription || state.post.excerpt);
  }, [state]);
  return state;
}

export function CmsArticle({ post, media }: { post: PublicPost; media: PublicMedia[] }) {
  const { navigate } = useRouter();
  const featured = media.find(m => m.id === post.featuredMediaId);
  const isPage = post.type === 'page';
  return (
    <main>
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
        {!isPage && <Button variant="ghost" size="sm" onClick={() => navigate('/learn')}><ArrowLeft aria-hidden className="size-3.5" />All articles</Button>}
        <header className="mt-6">
          {!isPage && post.category && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6F734B]">{post.category}</p>}
          <h1 className="mt-3 font-editorial text-4xl font-medium leading-tight tracking-[-0.02em] text-[#1D472D] sm:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-lg leading-8 text-[#5A6258]">{post.excerpt}</p>}
          {!isPage && <p className="mt-4 text-sm text-[#6F786D]">{[post.authorName, new Date(post.publishedAt).toLocaleDateString('en-NG', { dateStyle: 'long' })].filter(Boolean).join(' · ')}</p>}
        </header>
        {featured && <img src={featured.url} alt={featured.altText} className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />}
        <div className="mt-10"><BlocksView blocks={post.blocks} media={media} /></div>
        {post.tags.length > 0 && <ul className="mt-10 flex flex-wrap gap-2 border-t border-[#E4E5DC] pt-6" aria-label="Tags">
          {post.tags.map(t => <li key={t} className="rounded-full bg-[#EEF4EA] px-3 py-1 text-xs text-[#285B3B]">{t}</li>)}</ul>}
      </article>
    </main>
  );
}

export function CmsArticleLoading() {
  return <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6" role="status" aria-label="Loading article">
    <div className="h-4 w-24 animate-pulse rounded bg-[#E4E5DC]" /><div className="mt-4 h-10 w-3/4 animate-pulse rounded bg-[#E4E5DC]" />
    <div className="mt-8 aspect-[16/9] animate-pulse rounded-2xl bg-[#EEEFE8]" /></main>;
}
