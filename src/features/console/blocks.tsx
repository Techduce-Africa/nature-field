import React from 'react';
import { AlertCircle, CheckCircle2, Download, FileText, Info } from 'lucide-react';
import type { Block } from './api';
import { formatBytes } from './api';

export interface RenderMedia { id: string; url: string; title: string; altText: string; kind: string; fileName: string; sizeBytes: number }

const safeHref = (href: string) => /^(https:\/\/|\/(?!\/))/.test(href) ? href : null;

/** Renders **bold**, *italic* and [label](https://… or /path) without injecting HTML. */
export function InlineText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${match.index}`;
    if (match[1]) nodes.push(<strong key={key}>{match[1]}</strong>);
    else if (match[2]) nodes.push(<em key={key}>{match[2]}</em>);
    else {
      const href = safeHref(match[4]);
      nodes.push(href ? <a key={key} href={href} className="font-medium text-[#285B3B] underline underline-offset-4"
        {...(href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{match[3]}</a> : match[3]);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes.map((n, i) => typeof n === 'string' ? n.split('\n').flatMap((line, j) => j ? [<br key={`${i}-${j}`} />, line] : [line]) : n)}</>;
}

export function embedSource(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith('youtube.com')) { const id = u.searchParams.get('v'); return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null; }
    if (u.hostname === 'youtu.be') { const id = u.pathname.slice(1); return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null; }
    if (u.hostname.endsWith('vimeo.com')) { const id = u.pathname.split('/')[1]; return /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null; }
    if (u.hostname === 'open.spotify.com') return `https://open.spotify.com/embed${u.pathname}`;
    if (u.hostname.endsWith('soundcloud.com')) return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}`;
  } catch { /* invalid */ }
  return null;
}

function Missing({ what }: { what: string }) {
  return <p className="rounded-xl border border-dashed border-[#D6D9CF] p-4 text-sm text-[#6F786D]">{what} is not available.</p>;
}

const calloutStyle = {
  info: { cls: 'border-[#BCD0E6] bg-[#F1F6FB] text-[#1E3E60]', Icon: Info },
  success: { cls: 'border-[#BFD8B5] bg-[#F1F7EE] text-[#1D472D]', Icon: CheckCircle2 },
  warning: { cls: 'border-[#EED29A] bg-[#FFF8E8] text-[#6A4305]', Icon: AlertCircle },
};

export function BlockView({ block, media }: { block: Block; media: Map<string, RenderMedia> }) {
  switch (block.type) {
    case 'heading': {
      const Tag = `h${block.level}` as 'h2';
      const size = block.level === 2 ? 'text-2xl sm:text-3xl mt-10' : block.level === 3 ? 'text-xl sm:text-2xl mt-8' : 'text-lg mt-6';
      return <Tag className={`font-editorial font-semibold text-[#1D472D] ${size}`}>{block.text}</Tag>;
    }
    case 'paragraph': return <p className="text-base leading-8 text-[#2F362F]"><InlineText text={block.text} /></p>;
    case 'list': {
      const Tag = block.style === 'numbered' ? 'ol' : 'ul';
      return <Tag className={`space-y-2 pl-6 text-base leading-7 text-[#2F362F] ${block.style === 'numbered' ? 'list-decimal' : 'list-disc'}`}>
        {block.items.map((item, i) => <li key={i}><InlineText text={item} /></li>)}</Tag>;
    }
    case 'quote': return (
      <figure className="border-l-4 border-[#6F734B] pl-5">
        <blockquote className="font-editorial text-xl leading-8 text-[#1D472D]">“{block.text}”</blockquote>
        {block.cite && <figcaption className="mt-2 text-sm text-[#5A6258]">— {block.cite}</figcaption>}
      </figure>
    );
    case 'callout': {
      const { cls, Icon } = calloutStyle[block.tone];
      return <aside className={`flex gap-3 rounded-2xl border p-5 ${cls}`}><Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>{block.title && <p className="font-semibold">{block.title}</p>}<p className="text-sm leading-6"><InlineText text={block.text} /></p></div></aside>;
    }
    case 'image': {
      const m = media.get(block.mediaId);
      if (!m) return <Missing what="This image" />;
      return <figure><img src={m.url} alt={m.altText || m.title} loading="lazy" className="w-full rounded-2xl bg-[#F0F1EC] object-cover" />
        {block.caption && <figcaption className="mt-2 text-center text-sm text-[#5A6258]">{block.caption}</figcaption>}</figure>;
    }
    case 'gallery': return (
      <figure>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {block.mediaIds.map(id => { const m = media.get(id); return m
            ? <img key={id} src={m.url} alt={m.altText || m.title} loading="lazy" className="aspect-square w-full rounded-xl bg-[#F0F1EC] object-cover" />
            : <div key={id} className="aspect-square rounded-xl bg-[#F0F1EC]" />; })}
        </div>
        {block.caption && <figcaption className="mt-2 text-center text-sm text-[#5A6258]">{block.caption}</figcaption>}
      </figure>
    );
    case 'video': {
      const m = media.get(block.mediaId);
      if (!m) return <Missing what="This video" />;
      return <figure><video src={m.url} controls preload="metadata" className="w-full rounded-2xl bg-black" aria-label={m.title} />
        {block.caption && <figcaption className="mt-2 text-center text-sm text-[#5A6258]">{block.caption}</figcaption>}</figure>;
    }
    case 'audio': {
      const m = media.get(block.mediaId);
      if (!m) return <Missing what="This audio" />;
      return <figure className="rounded-2xl border border-[#E4E5DC] bg-white p-4"><p className="mb-2 text-sm font-semibold">{m.title}</p>
        <audio src={m.url} controls preload="metadata" className="w-full" />
        {block.caption && <figcaption className="mt-2 text-sm text-[#5A6258]">{block.caption}</figcaption>}</figure>;
    }
    case 'file': {
      const m = media.get(block.mediaId);
      if (!m) return <Missing what="This file" />;
      return <a href={m.url} className="flex items-center gap-4 rounded-2xl border border-[#E4E5DC] bg-white p-4 hover:border-[#285B3B]">
        <span className="grid size-11 place-items-center rounded-xl bg-[#EDF2E8] text-[#285B3B]"><FileText aria-hidden className="size-5" /></span>
        <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[#1F241F]">{block.label || m.title}</span>
          <span className="text-xs text-[#5A6258]">{m.fileName} · {formatBytes(m.sizeBytes)}</span></span>
        <Download aria-hidden className="size-5 text-[#285B3B]" /></a>;
    }
    case 'embed': {
      const src = embedSource(block.url);
      if (!src) return <Missing what="This embedded media" />;
      const audio = src.includes('spotify') || src.includes('soundcloud');
      return <figure><iframe src={src} title={block.caption || 'Embedded media'} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" referrerPolicy="strict-origin-when-cross-origin"
        className={`w-full rounded-2xl border-0 bg-[#F0F1EC] ${audio ? 'h-40' : 'aspect-video'}`} />
        {block.caption && <figcaption className="mt-2 text-center text-sm text-[#5A6258]">{block.caption}</figcaption>}</figure>;
    }
    case 'button': {
      const href = safeHref(block.href);
      if (!href) return null;
      return <p><a href={href} className={`inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-semibold ${block.style === 'primary'
        ? 'bg-[#285B3B] text-white hover:bg-[#1D472D]' : 'border border-[#285B3B] text-[#285B3B] hover:bg-[#EDF2E8]'}`}>{block.label}</a></p>;
    }
    case 'divider': return <hr className="border-[#E4E5DC]" />;
  }
}

export function BlocksView({ blocks, media }: { blocks: Block[]; media: RenderMedia[] }) {
  const map = new Map(media.map(m => [m.id, m]));
  return <div className="space-y-6">{blocks.map(block => <BlockView key={block.id} block={block} media={map} />)}</div>;
}
