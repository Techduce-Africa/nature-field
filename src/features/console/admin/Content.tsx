import React, { useEffect, useMemo, useState } from 'react';
import {
  AlignLeft, ArrowDown, ArrowUp, CalendarClock, Copy, Eye, FileText, GalleryHorizontal, GripVertical, Heading, Image as ImageIcon, Link2, List, Megaphone,
  Minus, Music, Newspaper, PenLine, Plus, Quote as QuoteIcon, Search, Trash2, Video, X,
} from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import { consoleApi, errorText, formatDate, isStatus, type Block, type ContentStatus, type MediaAsset, type MediaKind, type PostDetail, type PostFields } from '../api';
import { BlocksView, embedSource, type RenderMedia } from '../blocks';
import { ManageButton, useConsole } from '../AdminConsole';
import {
  Badge, Card, Confirm, Empty, ErrorPanel, inputClass, Loading, Modal, PageHeader, Pager, Select, SortHeader, StatusBadge, Table, Tabs, td, TextArea, TextInput,
  th, useDebounced, useLoad, useNotice, usePaged, useSorted,
} from '../kit';
import { MediaPicker, Thumb } from './Media';

type BlockType = Block['type'];
const palette: { type: BlockType; label: string; icon: React.ElementType }[] = [
  { type: 'heading', label: 'Heading', icon: Heading }, { type: 'paragraph', label: 'Paragraph', icon: AlignLeft }, { type: 'list', label: 'List', icon: List },
  { type: 'quote', label: 'Quote', icon: QuoteIcon }, { type: 'callout', label: 'Callout', icon: Megaphone }, { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'gallery', label: 'Gallery', icon: GalleryHorizontal }, { type: 'video', label: 'Video', icon: Video }, { type: 'audio', label: 'Audio', icon: Music },
  { type: 'file', label: 'File download', icon: FileText }, { type: 'embed', label: 'Embed', icon: Link2 }, { type: 'button', label: 'Button', icon: Megaphone },
  { type: 'divider', label: 'Divider', icon: Minus },
];
const blockId = () => `b${crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 16)}`;
function newBlock(type: BlockType): Block {
  const id = blockId();
  switch (type) {
    case 'heading': return { id, type, level: 2, text: '' };
    case 'paragraph': return { id, type, text: '' };
    case 'list': return { id, type, style: 'bulleted', items: [''] };
    case 'quote': return { id, type, text: '', cite: '' };
    case 'callout': return { id, type, tone: 'info', title: '', text: '' };
    case 'image': case 'video': case 'audio': return { id, type, mediaId: '', caption: '' };
    case 'gallery': return { id, type, mediaIds: [], caption: '' };
    case 'file': return { id, type, mediaId: '', label: '' };
    case 'embed': return { id, type, url: '', caption: '' };
    case 'button': return { id, type, label: '', href: '', style: 'primary' };
    default: return { id, type: 'divider' };
  }
}
const mediaKind: Partial<Record<BlockType, MediaKind | undefined>> = { image: 'image', gallery: 'image', video: 'video', audio: 'audio', file: undefined };

export const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

function blockProblem(b: Block): string | null {
  switch (b.type) {
    case 'heading': case 'paragraph': return b.text.trim() ? null : 'Add text or remove this block.';
    case 'list': return b.items.some(i => i.trim()) ? null : 'Add at least one list item.';
    case 'quote': case 'callout': return b.text.trim() ? null : 'Add text or remove this block.';
    case 'image': case 'video': case 'audio': case 'file': return b.mediaId ? null : 'Choose a file from the media library.';
    case 'gallery': return b.mediaIds.length >= 2 ? null : 'Choose at least two images.';
    case 'embed': return embedSource(b.url) ? null : 'Use a YouTube, Vimeo, Spotify or SoundCloud link.';
    case 'button': return !b.label.trim() ? 'Add a button label.' : /^(https:\/\/|\/(?!\/))/.test(b.href.trim()) ? null : 'Use an https:// link or a site path starting with /.';
    default: return null;
  }
}
const clean = (b: Block): Block => b.type === 'list' ? { ...b, items: b.items.map(i => i.trim()).filter(Boolean) } : b;

function BlockEditor({ block, onChange, media, onPick }: { block: Block; onChange: (b: Block) => void; media: Map<string, RenderMedia>; onPick: () => void }) {
  const textArea = (label: string, value: string, set: (v: string) => void, rows = 3, hint?: string) =>
    <TextArea label={label} rows={rows} value={value} onChange={e => set(e.target.value)} hint={hint} />;
  const chosen = (id: string) => media.get(id);
  switch (block.type) {
    case 'heading': return <div className="grid gap-3 sm:grid-cols-[1fr_9rem]"><TextInput label="Heading" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })} />
      <Select label="Level" value={block.level} onChange={e => onChange({ ...block, level: Number(e.target.value) as 2 | 3 | 4 })}><option value={2}>Heading</option><option value={3}>Subheading</option><option value={4}>Minor heading</option></Select></div>;
    case 'paragraph': return textArea('Paragraph', block.text, text => onChange({ ...block, text }), 5, 'Use **bold**, *italic* and [link text](https://…) for formatting.');
    case 'list': return <div className="space-y-2">
      <Select label="Style" value={block.style} onChange={e => onChange({ ...block, style: e.target.value as 'bulleted' | 'numbered' })}><option value="bulleted">Bulleted</option><option value="numbered">Numbered</option></Select>
      {block.items.map((item, i) => <div key={i} className="flex gap-2"><input aria-label={`Item ${i + 1}`} className={inputClass} value={item}
        onChange={e => onChange({ ...block, items: block.items.map((x, j) => j === i ? e.target.value : x) })}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onChange({ ...block, items: [...block.items.slice(0, i + 1), '', ...block.items.slice(i + 1)] }); } }} />
        <Button variant="ghost" size="sm" aria-label={`Remove item ${i + 1}`} disabled={block.items.length === 1} onClick={() => onChange({ ...block, items: block.items.filter((_, j) => j !== i) })}><X aria-hidden className="size-4" /></Button></div>)}
      <Button size="sm" variant="outline" onClick={() => onChange({ ...block, items: [...block.items, ''] })}><Plus aria-hidden className="size-3.5" />Add item</Button></div>;
    case 'quote': return <div className="space-y-3">{textArea('Quote', block.text, text => onChange({ ...block, text }))}<TextInput label="Attribution" value={block.cite} onChange={e => onChange({ ...block, cite: e.target.value })} /></div>;
    case 'callout': return <div className="space-y-3"><div className="grid gap-3 sm:grid-cols-[1fr_10rem]"><TextInput label="Title (optional)" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} />
      <Select label="Tone" value={block.tone} onChange={e => onChange({ ...block, tone: e.target.value as 'info' | 'success' | 'warning' })}><option value="info">Information</option><option value="success">Positive</option><option value="warning">Caution</option></Select></div>
      {textArea('Message', block.text, text => onChange({ ...block, text }))}</div>;
    case 'image': case 'video': case 'audio': case 'file': {
      const asset = chosen(block.mediaId);
      return <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#C9CDBF] p-3">
          {asset ? <><Thumb asset={{ ...asset, kind: asset.kind as MediaKind }} className="size-16 rounded-lg" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{asset.title}</p><p className="truncate text-xs text-[#6F786D]">{asset.fileName}</p></div></>
            : <p className="flex-1 text-sm text-[#5A6258]">No {block.type === 'file' ? 'file' : block.type} chosen.</p>}
          <Button size="sm" variant="outline" onClick={onPick}>{asset ? 'Replace' : 'Choose'}</Button>
        </div>
        {block.type === 'file' ? <TextInput label="Download label" value={block.label} placeholder={asset?.title} onChange={e => onChange({ ...block, label: e.target.value })} />
          : <TextInput label="Caption" value={block.caption} onChange={e => onChange({ ...block, caption: e.target.value })} />}
      </div>;
    }
    case 'gallery': return <div className="space-y-3">
      <div className="flex flex-wrap gap-2">{block.mediaIds.map(id => { const a = chosen(id); return <div key={id} className="relative">
        {a ? <Thumb asset={{ ...a, kind: 'image' }} className="size-20 rounded-lg" /> : <div className="size-20 rounded-lg bg-[#F1F2EC]" />}
        <button type="button" aria-label="Remove image" onClick={() => onChange({ ...block, mediaIds: block.mediaIds.filter(x => x !== id) })} className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-0.5 shadow ring-1 ring-[#E4E5DC]"><X aria-hidden className="size-3.5" /></button></div>; })}
        <button type="button" onClick={onPick} className="grid size-20 place-items-center rounded-lg border border-dashed border-[#C9CDBF] text-[#5A6258] hover:bg-[#F7F7F3]"><Plus aria-hidden className="size-5" /><span className="sr-only">Add images</span></button></div>
      <TextInput label="Caption" value={block.caption} onChange={e => onChange({ ...block, caption: e.target.value })} /></div>;
    case 'embed': return <div className="space-y-3"><TextInput label="Link" placeholder="https://www.youtube.com/watch?v=…" value={block.url} onChange={e => onChange({ ...block, url: e.target.value })} hint="YouTube, Vimeo, Spotify and SoundCloud are supported." />
      <TextInput label="Caption" value={block.caption} onChange={e => onChange({ ...block, caption: e.target.value })} /></div>;
    case 'button': return <div className="grid gap-3 sm:grid-cols-[1fr_1fr_9rem]"><TextInput label="Label" value={block.label} onChange={e => onChange({ ...block, label: e.target.value })} />
      <TextInput label="Link" placeholder="/shop or https://…" value={block.href} onChange={e => onChange({ ...block, href: e.target.value })} />
      <Select label="Style" value={block.style} onChange={e => onChange({ ...block, style: e.target.value as 'primary' | 'secondary' })}><option value="primary">Primary</option><option value="secondary">Secondary</option></Select></div>;
    default: return <p className="text-sm text-[#5A6258]">A horizontal divider between sections.</p>;
  }
}

function AddBlock({ onAdd, compact }: { onAdd: (type: BlockType) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button size="sm" variant={compact ? 'ghost' : 'outline'} aria-expanded={open} onClick={() => setOpen(o => !o)}><Plus aria-hidden className="size-4" />{compact ? 'Insert block' : 'Add block'}</Button>
      {open && <div role="menu" className="absolute left-0 z-20 mt-1 grid w-72 grid-cols-2 gap-1 rounded-xl border border-[#E4E5DC] bg-white p-2 shadow-xl" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
        {palette.map(p => <button key={p.type} role="menuitem" type="button" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#F1F5EE] focus:bg-[#F1F5EE] focus:outline-none"
          onClick={() => { onAdd(p.type); setOpen(false); }}><p.icon aria-hidden className="size-4 text-[#285B3B]" />{p.label}</button>)}
      </div>}
    </div>
  );
}

const emptyPost = (type: 'post' | 'page'): PostFields => ({ type, title: '', slug: '', excerpt: '', blocks: [newBlock('paragraph')], category: '', tags: [], featuredMediaId: null, seoTitle: '', seoDescription: '', authorName: '' });
const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const publicPath = (p: Pick<PostFields, 'type' | 'slug'>) => p.type === 'page' ? `/pages/${p.slug}` : `/learn/${p.slug}`;

function PostEditor({ id, type, onClose }: { id: string | null; type: 'post' | 'page'; onClose: (savedId?: string) => void }) {
  const notice = useNotice();
  const { canManage, me } = useConsole();
  const { navigate, pathname } = useRouter();
  const [fields, setFields] = useState<PostFields>(() => ({ ...emptyPost(type), authorName: me.name }));
  const [meta, setMeta] = useState<Pick<PostDetail, 'status' | 'publishedAt' | 'updatedAt' | 'revisions'> | null>(null);
  const [media, setMedia] = useState<Map<string, RenderMedia>>(new Map());
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [tagText, setTagText] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(!!id);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [view, setView] = useState<'write' | 'preview'>('write');
  const [picking, setPicking] = useState<{ blockId: string | 'featured'; kind?: MediaKind; multiple?: boolean } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [scheduling, setScheduling] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'delete' | 'unpublish' | 'archive' | null>(null);

  async function load(postId: string) {
    setLoading(true); setLoadError('');
    try {
      const { post, media: assets } = await consoleApi.post(postId);
      const { id: _id, status, publishedAt, updatedAt, createdAt: _c, revisions, ...rest } = post;
      setFields(rest); setMeta({ status, publishedAt, updatedAt, revisions }); setMedia(new Map(assets.map(a => [a.id, a]))); setTagText(''); setDirty(false);
    } catch (failure) { setLoadError(errorText(failure)); } finally { setLoading(false); }
  }
  useEffect(() => { if (id) void load(id); }, [id]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (patch: Partial<PostFields>) => { setFields(f => ({ ...f, ...patch })); setDirty(true); };
  const setBlock = (i: number, b: Block) => set({ blocks: fields.blocks.map((x, j) => j === i ? b : x) });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= fields.blocks.length || from === to) return;
    const blocks = [...fields.blocks]; const [b] = blocks.splice(from, 1); blocks.splice(to, 0, b); set({ blocks });
  };
  const insert = (at: number, t: BlockType) => { const blocks = [...fields.blocks]; blocks.splice(at, 0, newBlock(t)); set({ blocks }); };
  const remember = (assets: MediaAsset[]) => setMedia(m => { const next = new Map(m); assets.forEach(a => next.set(a.id, a)); return next; });

  function validate() {
    const next: Record<string, string> = {};
    if (!fields.title.trim()) next.title = 'Add a title.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.slug) || fields.slug.length < 2) next.slug = 'Use at least two lowercase letters or numbers, separated by dashes.';
    fields.blocks.forEach(b => { const p = blockProblem(b); if (p) next[b.id] = p; });
    setProblems(next);
    if (Object.keys(next).length) { setView('write'); notice('error', 'Fix the highlighted fields before saving.'); return false; }
    return true;
  }
  async function save(): Promise<string | null> {
    if (!validate()) return null;
    setBusy('save');
    try {
      const body = { ...fields, title: fields.title.trim(), blocks: fields.blocks.map(clean), ...(meta ? { expectedUpdatedAt: meta.updatedAt } : {}) };
      const saved = await consoleApi.savePost(body, id ?? undefined);
      notice('success', id ? 'Changes saved.' : 'Draft created.');
      setDirty(false);
      if (!id) return saved.id;
      await load(id);
      return id;
    } catch (failure) {
      notice('error', isStatus(failure, 409) ? 'Someone else changed this content. Reload to see the latest version before saving.' : errorText(failure));
      return null;
    } finally { setBusy(''); }
  }
  async function status(action: 'publish' | 'schedule' | 'unpublish' | 'archive', when?: string) {
    let postId = id;
    if (dirty || !postId) { postId = await save(); if (!postId) return; }
    setBusy(action);
    try {
      await consoleApi.postStatus(postId, action, when);
      notice('success', { publish: 'Published. It is now live on the website.', schedule: `Scheduled for ${formatDate(when, true)}.`, unpublish: 'Unpublished and returned to draft.', archive: 'Archived.' }[action]);
      setScheduling(null); setConfirm(null);
      if (!id) { navigate(`${pathname}?post=${postId}`, true); return; }
      await load(postId);
    } catch (failure) {
      notice('error', errorText(failure));
      if (!id && postId) navigate(`${pathname}?post=${postId}`, true);
    } finally { setBusy(''); }
  }
  async function remove() {
    if (!id) return;
    setBusy('delete');
    try { await consoleApi.deletePost(id); notice('success', 'Deleted.'); setDirty(false); onClose(); }
    catch (failure) { notice('error', errorText(failure)); setBusy(''); }
  }

  const featured = fields.featuredMediaId ? media.get(fields.featuredMediaId) : undefined;
  const mediaList = useMemo(() => [...media.values()], [media]);
  if (loadError) return <ErrorPanel message={loadError} retry={() => id && void load(id)} />;
  if (loading) return <Loading rows={6} />;
  const st: ContentStatus = meta?.status ?? 'draft';
  const label = fields.type === 'page' ? 'page' : 'article';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => { if (!dirty || window.confirm('Discard unsaved changes?')) onClose(); }}>← All content</Button>
        <StatusBadge status={st} />{dirty && <Badge tone="amber">Unsaved changes</Badge>}
        {st === 'published' && <a className="text-sm font-semibold text-[#285B3B] underline-offset-4 hover:underline" href={publicPath(fields)} target="_blank" rel="noreferrer">View live ↗</a>}
        <div className="ml-auto"><Tabs label="Editor view" value={view} onChange={setView} items={[{ id: 'write', label: 'Write' }, { id: 'preview', label: 'Preview' }]} /></div>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          {view === 'preview' ? (
            <Card><article className="mx-auto max-w-3xl py-4">
              {featured && <img src={featured.url} alt={featured.altText} className="mb-6 aspect-[16/8] w-full rounded-2xl object-cover" />}
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#285B3B]">{fields.category || 'Uncategorised'}</p>
              <h1 className="font-editorial mt-2 text-4xl leading-tight text-[#163823]">{fields.title || 'Untitled'}</h1>
              {fields.excerpt && <p className="mt-3 text-lg text-[#5A6258]">{fields.excerpt}</p>}
              <p className="mt-3 text-sm text-[#6F786D]">{fields.authorName}</p>
              <div className="mt-8"><BlocksView blocks={fields.blocks.filter(b => !blockProblem(b)).map(clean)} media={mediaList} /></div>
            </article></Card>
          ) : (
            <fieldset disabled={!canManage} className="space-y-4">
              <Card>
                <label className="sr-only" htmlFor="post-title">Title</label>
                <input id="post-title" value={fields.title} placeholder={`${fields.type === 'page' ? 'Page' : 'Article'} title`}
                  className="font-editorial w-full border-0 bg-transparent text-3xl text-[#163823] placeholder:text-[#B3B8AC] focus:outline-none"
                  onChange={e => set({ title: e.target.value, ...(!slugTouched ? { slug: slugify(e.target.value) } : {}) })} />
                {problems.title && <p role="alert" className="mt-1 text-xs text-[#A32A24]">{problems.title}</p>}
                <TextArea label="Summary" rows={2} value={fields.excerpt} maxLength={400} onChange={e => set({ excerpt: e.target.value })} hint="Shown on listing pages and used as a fallback description." />
              </Card>
              <ol className="space-y-3" aria-label="Content blocks">
                {fields.blocks.map((b, i) => {
                  const meta = palette.find(p => p.type === b.type)!;
                  return (
                    <li key={b.id} draggable={canManage} onDragStart={e => { setDragging(i); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDragging(null)}
                      onDragOver={e => { if (dragging !== null) e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (dragging !== null) move(dragging, i); setDragging(null); }}
                      className={`group rounded-2xl border bg-white p-4 shadow-sm transition ${dragging === i ? 'opacity-50' : ''} ${problems[b.id] ? 'border-[#E8B4B0]' : 'border-[#E4E5DC]'}`}>
                      <div className="mb-3 flex items-center gap-2">
                        <GripVertical aria-hidden className="size-4 cursor-grab text-[#A4AA9E]" /><meta.icon aria-hidden className="size-4 text-[#285B3B]" />
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#5A6258]">{meta.label}</span>
                        <span className="ml-auto flex items-center gap-1">
                          <Button variant="ghost" size="sm" aria-label={`Move ${meta.label} block up`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp aria-hidden className="size-4" /></Button>
                          <Button variant="ghost" size="sm" aria-label={`Move ${meta.label} block down`} disabled={i === fields.blocks.length - 1} onClick={() => move(i, i + 1)}><ArrowDown aria-hidden className="size-4" /></Button>
                          <Button variant="ghost" size="sm" aria-label={`Duplicate ${meta.label} block`} onClick={() => { const blocks = [...fields.blocks]; blocks.splice(i + 1, 0, { ...structuredClone(b), id: blockId() }); set({ blocks }); }}><Copy aria-hidden className="size-4" /></Button>
                          <Button variant="ghost" size="sm" aria-label={`Remove ${meta.label} block`} onClick={() => set({ blocks: fields.blocks.filter((_, j) => j !== i) })}><Trash2 aria-hidden className="size-4" /></Button>
                        </span>
                      </div>
                      <BlockEditor block={b} media={media} onChange={nb => setBlock(i, nb)}
                        onPick={() => setPicking({ blockId: b.id, kind: mediaKind[b.type], multiple: b.type === 'gallery' })} />
                      {problems[b.id] && <p role="alert" className="mt-2 text-xs text-[#A32A24]">{problems[b.id]}</p>}
                      {canManage && <div className="mt-3 opacity-60 transition group-focus-within:opacity-100 group-hover:opacity-100"><AddBlock compact onAdd={t => insert(i + 1, t)} /></div>}
                    </li>);
                })}
              </ol>
              {!fields.blocks.length && <Empty icon={PenLine} title="No content yet" text="Add a block to start writing." />}
              {canManage && <AddBlock onAdd={t => insert(fields.blocks.length, t)} />}
            </fieldset>
          )}
        </div>
        <aside className="space-y-4">
          <Card title="Publishing" description={meta?.publishedAt ? `${st === 'scheduled' ? 'Goes live' : 'Published'} ${formatDate(meta.publishedAt, true)}` : 'Not yet published'}>
            {canManage ? <div className="flex flex-wrap gap-2">
              <Button variant="outline" loading={busy === 'save'} disabled={!!busy || (!dirty && !!id)} onClick={() => void save().then(saved => { if (saved && !id) navigate(`${pathname}?post=${saved}`, true); })}>{id ? 'Save' : 'Save draft'}</Button>
              {st !== 'published' && <Button loading={busy === 'publish'} disabled={!!busy} onClick={() => void status('publish')}>Publish now</Button>}
              {st !== 'published' && <Button variant="outline" disabled={!!busy} onClick={() => setScheduling(toLocalInput(new Date(Date.now() + 3600000)))}><CalendarClock aria-hidden className="size-4" />Schedule</Button>}
              {(st === 'published' || st === 'scheduled') && <Button variant="outline" disabled={!!busy} onClick={() => setConfirm('unpublish')}>{st === 'scheduled' ? 'Cancel schedule' : 'Unpublish'}</Button>}
              {st !== 'archived' && id && <Button variant="ghost" disabled={!!busy} onClick={() => setConfirm('archive')}>Archive</Button>}
              {id && st !== 'published' && <Button variant="ghost" disabled={!!busy} className="text-[#A32A24]" onClick={() => setConfirm('delete')}><Trash2 aria-hidden className="size-4" />Delete</Button>}
            </div> : <p className="text-sm text-[#5A6258]">Read-only access.</p>}
            {st === 'published' && dirty && <p className="mt-3 text-xs text-[#6A4305]">Saving updates the live {label} immediately.</p>}
          </Card>
          <Card title="Featured image">
            {featured ? <div className="space-y-2"><img src={featured.url} alt={featured.altText} className="aspect-video w-full rounded-lg object-cover" />
              <div className="flex gap-2"><Button size="sm" variant="outline" disabled={!canManage} onClick={() => setPicking({ blockId: 'featured', kind: 'image' })}>Replace</Button>
                <Button size="sm" variant="ghost" disabled={!canManage} onClick={() => set({ featuredMediaId: null })}>Remove</Button></div></div>
              : <Button variant="outline" disabled={!canManage} onClick={() => setPicking({ blockId: 'featured', kind: 'image' })}><ImageIcon aria-hidden className="size-4" />Choose image</Button>}
          </Card>
          <Card title="Details">
            <fieldset disabled={!canManage} className="space-y-3">
              <Select label="Type" value={fields.type} onChange={e => set({ type: e.target.value as 'post' | 'page' })}><option value="post">Article (Learn)</option><option value="page">Page</option></Select>
              <TextInput label="URL slug" value={fields.slug} error={problems.slug} onChange={e => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }} hint={fields.slug ? publicPath(fields) : undefined} />
              <TextInput label="Category" value={fields.category} maxLength={60} onChange={e => set({ category: e.target.value })} />
              <div>
                <TextInput label="Tags" value={tagText} placeholder="Type a tag and press Enter" onChange={e => setTagText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); const t = tagText.trim().slice(0, 40); if (t && !fields.tags.includes(t) && fields.tags.length < 20) set({ tags: [...fields.tags, t] }); setTagText(''); } }} />
                {fields.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{fields.tags.map(t => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EA] px-2.5 py-1 text-xs text-[#285B3B]">{t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set({ tags: fields.tags.filter(x => x !== t) })}><X aria-hidden className="size-3" /></button></span>)}</div>}
              </div>
              <TextInput label="Author" value={fields.authorName} maxLength={120} onChange={e => set({ authorName: e.target.value })} />
            </fieldset>
          </Card>
          <Card title="Search appearance">
            <fieldset disabled={!canManage} className="space-y-3">
              <TextInput label="SEO title" value={fields.seoTitle} maxLength={70} placeholder={fields.title} onChange={e => set({ seoTitle: e.target.value })} hint={`${fields.seoTitle.length}/70`} />
              <TextArea label="Meta description" rows={3} value={fields.seoDescription} maxLength={160} placeholder={fields.excerpt} onChange={e => set({ seoDescription: e.target.value })} hint={`${fields.seoDescription.length}/160`} />
              <div className="rounded-lg bg-[#F7F7F3] p-3 text-sm"><p className="truncate text-[#1A55B8]">{fields.seoTitle || fields.title || 'Title'} | Nature Field</p>
                <p className="truncate text-xs text-[#2F6B3C]">naturefield{fields.slug ? publicPath(fields) : ''}</p><p className="line-clamp-2 text-xs text-[#5A6258]">{fields.seoDescription || fields.excerpt || 'Add a description.'}</p></div>
            </fieldset>
          </Card>
          {meta && meta.revisions.length > 0 && <Card title="History">
            <ol className="space-y-2 text-sm">{meta.revisions.map(r => <li key={r.id} className="flex justify-between gap-2"><span><span className="font-semibold capitalize">{r.action}</span> · v{r.version}<span className="block text-xs text-[#6F786D]">{r.actor}</span></span>
              <span className="whitespace-nowrap text-xs text-[#6F786D]">{formatDate(r.createdAt, true)}</span></li>)}</ol>
          </Card>}
        </aside>
      </div>
      <MediaPicker open={!!picking} kind={picking?.kind} multiple={picking?.multiple} onClose={() => setPicking(null)} onPick={assets => {
        if (!picking || !assets.length) return;
        remember(assets);
        if (picking.blockId === 'featured') set({ featuredMediaId: assets[0].id });
        else {
          const i = fields.blocks.findIndex(b => b.id === picking.blockId); const b = fields.blocks[i];
          if (b?.type === 'gallery') setBlock(i, { ...b, mediaIds: [...new Set([...b.mediaIds, ...assets.map(a => a.id)])].slice(0, 24) });
          else if (b && 'mediaId' in b) setBlock(i, { ...b, mediaId: assets[0].id });
        }
        if (assets.some(a => a.visibility !== 'public')) notice('error', 'Private files must be made public in the media library before this can be published.');
        setPicking(null);
      }} />
      <Modal open={scheduling !== null} title={`Schedule ${label}`} onClose={() => setScheduling(null)}
        footer={<><Button variant="outline" onClick={() => setScheduling(null)}>Cancel</Button><Button loading={busy === 'schedule'} onClick={() => {
          const when = scheduling ? new Date(scheduling) : null;
          if (!when || Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60000) { notice('error', 'Choose a time at least one minute from now.'); return; }
          void status('schedule', when.toISOString());
        }}>Schedule</Button></>}>
        <TextInput label="Publish at (your local time)" type="datetime-local" value={scheduling ?? ''} min={toLocalInput(new Date())} onChange={e => setScheduling(e.target.value)} />
      </Modal>
      <Confirm open={confirm === 'unpublish'} title={st === 'scheduled' ? 'Cancel the schedule?' : `Unpublish this ${label}?`} confirmLabel={st === 'scheduled' ? 'Cancel schedule' : 'Unpublish'} busy={busy === 'unpublish'}
        message="It returns to draft and is removed from the website." onClose={() => setConfirm(null)} onConfirm={() => void status('unpublish')} />
      <Confirm open={confirm === 'archive'} title={`Archive this ${label}?`} confirmLabel="Archive" busy={busy === 'archive'} message="Archived content is hidden from the website and kept for reference."
        onClose={() => setConfirm(null)} onConfirm={() => void status('archive')} />
      <Confirm open={confirm === 'delete'} danger title={`Delete “${fields.title || 'Untitled'}”?`} confirmLabel="Delete permanently" busy={busy === 'delete'}
        message="This cannot be undone. The revision history is removed with it." onClose={() => setConfirm(null)} onConfirm={() => void remove()} />
    </div>
  );
}

export function ContentPage() {
  const { search, navigate, pathname } = useRouter();
  const params = new URLSearchParams(search);
  const open = params.get('post');
  const [status, setStatus] = useState<'' | ContentStatus>('');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const { data, error, loading, reload } = useLoad(() => consoleApi.posts({ q: query, status }), [query, status, open]);
  const { sorted, sort, onSort } = useSorted(data?.posts ?? [], 'updated' as 'updated' | 'title' | 'published',
    (p, k) => k === 'title' ? p.title.toLowerCase() : k === 'published' ? Date.parse(p.publishedAt ?? '') || 0 : Date.parse(p.updatedAt), -1);
  const paged = usePaged(sorted, 20);
  if (open === 'new' || (open && /^[0-9a-f-]{36}$/.test(open))) {
    return <PostEditor key={open} id={open === 'new' ? null : open} type={params.get('type') === 'page' ? 'page' : 'post'} onClose={() => navigate(pathname)} />;
  }
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Articles & pages" description="Write, schedule and publish content for the Nature Field website."
        actions={<><ManageButton variant="outline" onClick={() => navigate(`${pathname}?post=new&type=page`)}><Plus aria-hidden className="size-4" />New page</ManageButton>
          <ManageButton onClick={() => navigate(`${pathname}?post=new`)}><PenLine aria-hidden className="size-4" />New article</ManageButton></>} />
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1"><span className="sr-only">Search content</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search titles, slugs and categories" value={q} onChange={e => setQ(e.target.value)} /></label>
          <Tabs label="Status" value={status} onChange={setStatus} items={[{ id: '', label: 'All' }, { id: 'draft', label: 'Drafts' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'published', label: 'Published' }, { id: 'archived', label: 'Archived' }]} />
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div> : sorted.length ? <>
          <Table label="Content">
            <thead><tr><SortHeader label="Title" sortKey="title" sort={sort} onSort={onSort} /><th className={th}>Type</th><th className={th}>Status</th><th className={th}>Category</th>
              <SortHeader label="Published" sortKey="published" sort={sort} onSort={onSort} /><SortHeader label="Updated" sortKey="updated" sort={sort} onSort={onSort} /><th className={`${th} text-right`}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{paged.slice.map(p => (
              <tr key={p.id} className="hover:bg-[#FAFAF7]">
                <td className={td}><button type="button" className="text-left font-semibold text-[#163823] underline-offset-4 hover:underline" onClick={() => navigate(`${pathname}?post=${p.id}`)}>{p.title}</button>
                  <p className="text-xs text-[#6F786D]">/{p.slug}{p.authorName ? ` · ${p.authorName}` : ''}</p></td>
                <td className={td}><Badge>{p.type === 'page' ? 'Page' : 'Article'}</Badge></td><td className={td}><StatusBadge status={p.status} /></td>
                <td className={td}>{p.category || '—'}</td><td className={`${td} whitespace-nowrap text-xs`}>{p.publishedAt ? formatDate(p.publishedAt, true) : '—'}</td>
                <td className={`${td} whitespace-nowrap text-xs`}>{formatDate(p.updatedAt, true)}</td>
                <td className={`${td} text-right`}>{p.status === 'published' && <a aria-label={`View ${p.title} on the website`} href={publicPath(p)} target="_blank" rel="noreferrer" className="inline-flex rounded-md p-1.5 text-[#285B3B] hover:bg-[#EEF4EA]"><Eye aria-hidden className="size-4" /></a>}</td>
              </tr>))}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={Newspaper} title={q || status ? 'No content matches' : 'No content yet'} text="Articles you publish appear on the Learn section of the website." /></div>}
      </Card>
    </div>
  );
}
