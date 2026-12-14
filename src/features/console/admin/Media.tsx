import React, { useCallback, useRef, useState } from 'react';
import { Check, Copy, File as FileIcon, FileSpreadsheet, FileText, Film, Image as ImageIcon, Lock, Music, Presentation, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { Button } from '../../../components/ui';
import { consoleApi, errorText, formatBytes, formatDate, uploadFile, type MediaAsset, type MediaKind } from '../api';
import { useConsole } from '../AdminConsole';
import {
  Badge, Card, Confirm, Drawer, Empty, ErrorPanel, inputClass, Loading, PageHeader, Select, Tabs, TextInput, useDebounced, useLoad, useNotice,
} from '../kit';

export const acceptedFiles = '.jpg,.jpeg,.png,.gif,.webp,.avif,.mp4,.mov,.webm,.mp3,.m4a,.wav,.ogg,.pdf,.doc,.docx,.txt,.xls,.xlsx,.csv,.ppt,.pptx';
const kindIcon: Record<MediaKind, React.ElementType> = { image: ImageIcon, video: Film, audio: Music, document: FileText, spreadsheet: FileSpreadsheet, presentation: Presentation };
const kinds: { id: '' | MediaKind; label: string }[] = [{ id: '', label: 'All' }, { id: 'image', label: 'Images' }, { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' }, { id: 'document', label: 'Documents' }, { id: 'spreadsheet', label: 'Spreadsheets' }, { id: 'presentation', label: 'Presentations' }];

export function Thumb({ asset, className = '' }: { asset: Pick<MediaAsset, 'kind' | 'url' | 'altText' | 'title'>; className?: string }) {
  if (asset.kind === 'image') return <img src={asset.url} alt={asset.altText || asset.title} loading="lazy" className={`bg-[#F0F1EC] object-cover ${className}`} />;
  const Icon = kindIcon[asset.kind] ?? FileIcon;
  return <div className={`grid place-items-center bg-[#EDF2E8] text-[#285B3B] ${className}`}><Icon aria-hidden className="size-8" /></div>;
}

interface UploadItem { key: string; name: string; progress: number; error?: string; done?: boolean }

export function Uploader({ onUploaded, folder, accept = acceptedFiles, compact }: { onUploaded: (asset: MediaAsset) => void; folder?: string; accept?: string; compact?: boolean }) {
  const { canManage } = useConsole();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const start = useCallback((files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${Math.random()}`;
      setItems(list => [...list, { key, name: file.name, progress: 0 }]);
      const update = (patch: Partial<UploadItem>) => setItems(list => list.map(i => i.key === key ? { ...i, ...patch } : i));
      uploadFile(file, { folder, visibility }, progress => update({ progress }))
        .then(asset => { update({ done: true, progress: 1 }); onUploaded(asset); window.setTimeout(() => setItems(list => list.filter(i => i.key !== key)), 2500); })
        .catch(failure => update({ error: errorText(failure, 'Upload failed.') }));
    }
  }, [folder, visibility, onUploaded]);
  if (!canManage) return null;
  return (
    <div className="space-y-2">
      <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) start(e.dataTransfer.files); }}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-center transition-colors ${compact ? 'p-4' : 'p-8'} ${drag ? 'border-[#285B3B] bg-[#EDF2E8]' : 'border-[#C9CDBF] bg-[#FBFBF8]'}`}>
        <UploadCloud aria-hidden className="size-7 text-[#285B3B]" />
        <p className="text-sm font-semibold text-[#1F241F]">Drag files here or <button type="button" className="text-[#285B3B] underline underline-offset-4" onClick={() => input.current?.click()}>browse</button></p>
        <p className="text-xs text-[#6F786D]">Images, video, audio, PDF, Word, Excel, CSV and PowerPoint. Images up to 15 MB, audio 30 MB, documents 25 MB, presentations 50 MB, video 100 MB.</p>
        {!compact && <label className="mt-1 flex items-center gap-2 text-xs text-[#5A6258]">Visibility
          <select className="rounded-md border border-[#C9CDBF] px-2 py-1" value={visibility} onChange={e => setVisibility(e.target.value as 'public')}>
            <option value="public">Public (usable on website)</option><option value="private">Private (staff only)</option></select></label>}
        <input ref={input} type="file" multiple accept={accept} className="sr-only" aria-label="Choose files to upload"
          onChange={e => { if (e.target.files?.length) start(e.target.files); e.target.value = ''; }} />
      </div>
      {items.length > 0 && <ul className="space-y-1.5" aria-label="Uploads">{items.map(item => (
        <li key={item.key} className={`rounded-lg border px-3 py-2 text-xs ${item.error ? 'border-[#F0C9C5] bg-[#FDF6F5]' : 'border-[#E4E5DC] bg-white'}`}>
          <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{item.name}</span>
            {item.error ? <button type="button" aria-label={`Dismiss ${item.name}`} onClick={() => setItems(l => l.filter(i => i.key !== item.key))}><X aria-hidden className="size-3.5" /></button>
              : item.done ? <span className="flex items-center gap-1 text-[#285B3B]"><Check aria-hidden className="size-3.5" />Uploaded</span> : <span>{Math.round(item.progress * 100)}%</span>}</div>
          {item.error ? <p role="alert" className="mt-1 text-[#A32A24]">{item.error}</p> : <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#F0F1EC]" role="progressbar" aria-valuenow={Math.round(item.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${item.name}`}>
            <div className="h-1 rounded-full bg-[#285B3B] transition-[width]" style={{ width: `${item.progress * 100}%` }} /></div>}
        </li>))}</ul>}
    </div>
  );
}

function MediaDetail({ asset, onClose, onChanged, onDeleted }: { asset: MediaAsset; onClose: () => void; onChanged: (a: MediaAsset) => void; onDeleted: (id: string) => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [form, setForm] = useState({ title: asset.title, altText: asset.altText, folder: asset.folder, visibility: asset.visibility });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const replace = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<number | null>(null);
  async function save() {
    setBusy(true);
    try { const { asset: next } = await consoleApi.updateMedia(asset.id, form); onChanged(next); notice('success', 'File details saved.'); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true);
    try { await consoleApi.deleteMedia(asset.id); onDeleted(asset.id); notice('success', 'File deleted.'); }
    catch (failure) { notice('error', errorText(failure)); setConfirm(false); } finally { setBusy(false); }
  }
  return (
    <Drawer open title={asset.title} description={`${asset.fileName} · ${formatBytes(asset.sizeBytes)}`} onClose={onClose}
      footer={canManage && <><Button variant="danger" onClick={() => setConfirm(true)}><Trash2 aria-hidden className="size-4" />Delete</Button>
        <Button loading={busy} onClick={() => void save()}>Save details</Button></>}>
      <div className="space-y-5">
        <div className="overflow-hidden rounded-2xl border border-[#E4E5DC] bg-white">
          {asset.kind === 'video' ? <video src={asset.url} controls className="max-h-80 w-full bg-black" />
            : asset.kind === 'audio' ? <div className="p-5"><audio src={asset.url} controls className="w-full" /></div>
            : asset.mimeType === 'application/pdf' ? <iframe src={asset.url} title={asset.title} className="h-80 w-full" />
            : <Thumb asset={asset} className="max-h-80 w-full object-contain" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={asset.visibility === 'public' ? 'green' : 'grey'}>{asset.visibility === 'private' && <Lock aria-hidden className="size-3" />}{asset.visibility}</Badge>
          <Badge>{asset.kind}</Badge><Badge>{asset.mimeType.split(';')[0]}</Badge>
        </div>
        <TextInput label="Title" value={form.title} disabled={!canManage} onChange={e => setForm({ ...form, title: e.target.value })} />
        {asset.kind === 'image' && <TextInput label="Alternative text" hint="Describe the image for people using screen readers." value={form.altText} disabled={!canManage} onChange={e => setForm({ ...form, altText: e.target.value })} />}
        <TextInput label="Folder" value={form.folder} disabled={!canManage} onChange={e => setForm({ ...form, folder: e.target.value })} />
        <Select label="Visibility" value={form.visibility} disabled={!canManage} onChange={e => setForm({ ...form, visibility: e.target.value as 'public' })}
          hint="Private files can only be opened by signed-in staff and cannot be used in published content.">
          <option value="public">Public</option><option value="private">Private</option></Select>
        <div className="rounded-xl bg-[#F5F6F1] p-3 text-xs text-[#5A6258]">
          <p>Uploaded by {asset.uploadedBy} on {formatDate(asset.createdAt, true)}</p>
          <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate">{asset.url}</code>
            <button type="button" className="inline-flex items-center gap-1 font-semibold text-[#285B3B]" onClick={() => void navigator.clipboard?.writeText(new URL(asset.url, location.origin).href).then(() => notice('success', 'Link copied.'))}><Copy aria-hidden className="size-3.5" />Copy link</button></div>
        </div>
        {canManage && <div>
          <Button variant="outline" size="sm" loading={replacing !== null} onClick={() => replace.current?.click()}>Replace file…</Button>
          {replacing !== null && <span className="ml-2 text-xs text-[#5A6258]">{Math.round(replacing * 100)}%</span>}
          <p className="mt-1 text-xs text-[#6F786D]">Replacing keeps this file's link and every place it is used. The new file must be the same type ({asset.kind}).</p>
          <input ref={replace} type="file" className="sr-only" aria-label="Choose replacement file" accept={acceptedFiles} onChange={e => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            setReplacing(0);
            uploadFile(file, { replaceId: asset.id }, setReplacing).then(next => { onChanged(next); notice('success', 'File replaced.'); })
              .catch(failure => notice('error', errorText(failure))).finally(() => setReplacing(null));
          }} />
        </div>}
      </div>
      <Confirm open={confirm} title="Delete this file?" danger confirmLabel="Delete file" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => void remove()}
        message="The file is permanently removed from storage. Files still used by products or content cannot be deleted." />
    </Drawer>
  );
}

function useMediaQuery(kind: string) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebounced(q.trim());
  const result = useLoad(() => consoleApi.media({ q: query, kind, page }), [query, kind, page]);
  return { q, setQ: (v: string) => { setQ(v); setPage(1); }, page, setPage, ...result };
}

export function MediaPage() {
  const notice = useNotice();
  const [kind, setKind] = useState<'' | MediaKind>('');
  const { q, setQ, page, setPage, data, setData, error, loading, reload } = useMediaQuery(kind);
  const [open, setOpen] = useState<MediaAsset | null>(null);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Media library" description="Upload once and reuse files across products, blog posts and pages."
        actions={data && <Badge tone={data.storage ? 'green' : 'red'}>{data.storage ? `Storage: ${data.storage}` : 'Storage not configured'}</Badge>} />
      {data && !data.storage && <ErrorPanel message="Durable storage is not configured, so uploads are disabled. Set NF_STORAGE_DRIVER=s3 and the NF_S3_* variables." />}
      {data?.storage && <Uploader onUploaded={asset => { setData(d => d && { ...d, total: d.total + 1, assets: [asset, ...d.assets] }); notice('success', `${asset.fileName} uploaded.`); }} />}
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1"><span className="sr-only">Search media</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search by title, file name or folder" value={q} onChange={e => setQ(e.target.value)} /></label>
          <Tabs label="File type" value={kind} onChange={v => { setKind(v); setPage(1); }} items={kinds} />
        </div>
        <div className="p-4">
          {error ? <ErrorPanel message={error} retry={reload} /> : loading && !data ? <Loading /> : data?.assets.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {data.assets.map(a => (
                <li key={a.id}><button type="button" onClick={() => setOpen(a)} className="group block w-full overflow-hidden rounded-xl border border-[#E4E5DC] bg-white text-left hover:border-[#285B3B] focus-visible:outline-2 focus-visible:outline-[#285B3B]">
                  <Thumb asset={a} className="aspect-square w-full" />
                  <div className="p-2"><p className="truncate text-xs font-semibold text-[#1F241F]">{a.title}</p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-[#6F786D]">{a.visibility === 'private' && <Lock aria-label="Private" className="size-3" />}{a.folder} · {formatBytes(a.sizeBytes)}</p></div>
                </button></li>))}
            </ul>
          ) : <Empty icon={ImageIcon} title={q || kind ? 'No files match' : 'No files uploaded yet'} text="Uploaded files appear here." />}
        </div>
        {data && pages > 1 && <div className="flex items-center justify-between border-t border-[#EEEFE8] px-4 py-3 text-xs text-[#5A6258]">
          <span>{data.total} files</span><div className="flex gap-2"><Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="self-center">Page {page} of {pages}</span><Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
      </Card>
      {open && <MediaDetail key={open.id} asset={open} onClose={() => setOpen(null)}
        onChanged={a => { setOpen(a); setData(d => d && { ...d, assets: d.assets.map(x => x.id === a.id ? a : x) }); }}
        onDeleted={id => { setOpen(null); setData(d => d && { ...d, total: d.total - 1, assets: d.assets.filter(x => x.id !== id) }); }} />}
    </div>
  );
}

export function MediaPicker({ open, kind, multiple, onClose, onPick }: {
  open: boolean; kind?: MediaKind; multiple?: boolean; onClose: () => void; onPick: (assets: MediaAsset[]) => void;
}) {
  const { q, setQ, page, setPage, data, setData, error, loading, reload } = useMediaQuery(kind ?? '');
  const [selected, setSelected] = useState<MediaAsset[]>([]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const toggle = (a: MediaAsset) => {
    if (!multiple) { onPick([a]); return; }
    setSelected(s => s.some(x => x.id === a.id) ? s.filter(x => x.id !== a.id) : [...s, a]);
  };
  if (!open) return null;
  return (
    <Drawer open wide title={`Choose ${kind ? `${kind} ` : ''}file${multiple ? 's' : ''}`} description="Only public files can be used in published content." onClose={onClose}
      footer={multiple && <><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!selected.length} onClick={() => onPick(selected)}>Use {selected.length || ''} selected</Button></>}>
      <div className="space-y-4">
        {data?.storage && <Uploader compact onUploaded={a => setData(d => d && { ...d, assets: [a, ...d.assets] })} accept={kind === 'image' ? '.jpg,.jpeg,.png,.gif,.webp,.avif' : kind === 'video' ? '.mp4,.mov,.webm' : kind === 'audio' ? '.mp3,.m4a,.wav,.ogg' : acceptedFiles} />}
        <label className="relative block"><span className="sr-only">Search files</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
          <input className={`${inputClass} pl-9`} placeholder="Search files" value={q} onChange={e => setQ(e.target.value)} /></label>
        {error ? <ErrorPanel message={error} retry={reload} /> : loading && !data ? <Loading /> : data?.assets.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{data.assets.map(a => {
            const isSelected = selected.some(x => x.id === a.id);
            return <li key={a.id}><button type="button" aria-pressed={multiple ? isSelected : undefined} onClick={() => toggle(a)}
              className={`relative block w-full overflow-hidden rounded-xl border-2 bg-white text-left ${isSelected ? 'border-[#285B3B]' : 'border-transparent hover:border-[#C9CDBF]'}`}>
              <Thumb asset={a} className="aspect-square w-full" />
              {a.visibility === 'private' && <span className="absolute left-2 top-2"><Badge><Lock aria-hidden className="size-3" />Private</Badge></span>}
              {isSelected && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-[#285B3B] text-white"><Check aria-hidden className="size-4" /></span>}
              <p className="truncate p-2 text-xs font-medium">{a.title}</p></button></li>;
          })}</ul>
        ) : <Empty title="No files found" text="Upload a file above." />}
        {pages > 1 && <div className="flex justify-center gap-2"><Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </div>
    </Drawer>
  );
}

