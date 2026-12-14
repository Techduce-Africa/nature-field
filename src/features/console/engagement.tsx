import { useState, type FormEvent } from 'react';
import { Bell, CheckCheck, LifeBuoy, MessageSquare, Plus } from 'lucide-react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { errorText, formatDate, platformApi, type Portal, type TicketStatus } from './api';
import { Badge, Card, Drawer, Empty, ErrorPanel, Loading, PageHeader, StatusBadge, Tabs, TextArea, TextInput, useLoad, useNotice } from './kit';

const ticketLabel: Record<TicketStatus, string> = { open: 'Awaiting reply', answered: 'Answered', closed: 'Closed' };

export function NotificationsPage({ signIn, onChanged }: { signIn: string; onChanged?: () => void }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const { data, error, loading, reload, setData } = useLoad(() => platformApi.notifications(), [], signIn);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  async function open(id: string, link: string) {
    try { await platformApi.readNotification(id); onChanged?.(); }
    catch (failure) { notice('error', errorText(failure, 'Could not mark this notification as read.')); }
    if (link) navigate(link); else reload();
  }
  async function readAll() {
    try { await platformApi.readAllNotifications(); if (data) setData({ unread: 0, notifications: data.notifications.map(n => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) }); onChanged?.(); }
    catch (failure) { notice('error', errorText(failure)); }
  }
  const list = (data?.notifications ?? []).filter(n => filter === 'all' || !n.readAt);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Inbox" title="Notifications" description="Order, payment, support and account updates for your account."
        actions={!!data?.unread && <Button variant="outline" onClick={() => void readAll()}><CheckCheck aria-hidden className="size-4" />Mark all read</Button>} />
      <Card padded={false}>
        <div className="border-b border-[#EEEFE8] p-4"><Tabs label="Filter" value={filter} onChange={setFilter}
          items={[{ id: 'all', label: 'All' }, { id: 'unread', label: 'Unread', count: data?.unread }]} /></div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div>
          : list.length ? (
            <ul className="divide-y divide-[#F0F1EC]">{list.map(n => (
              <li key={n.id}>
                <button type="button" onClick={() => void open(n.id, n.link)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-[#FAFAF7] focus:bg-[#FAFAF7] focus:outline-none">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? 'bg-transparent' : 'bg-[#2E7D4F]'}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.readAt ? 'text-[#2F362F]' : 'font-semibold text-[#163823]'}`}>{n.title}{!n.readAt && <span className="sr-only"> (unread)</span>}</span>
                    {n.body && <span className="block text-sm text-[#5A6258]">{n.body}</span>}
                    <span className="block text-xs text-[#8A9186]">{formatDate(n.createdAt, true)}</span>
                  </span>
                </button>
              </li>))}</ul>
          ) : <div className="p-5"><Empty icon={Bell} title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'} text="Updates about your orders and requests appear here." /></div>}
      </Card>
    </div>
  );
}

export function SupportPage({ portal, signIn, orderRefs = [] }: { portal: Portal; signIn: string; orderRefs?: string[] }) {
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.tickets(portal), [portal], signIn);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState({ subject: '', orderRef: '', body: '' });
  const [busy, setBusy] = useState(false);
  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { ticket } = await platformApi.openTicket({ portal, ...form });
      notice('success', `Support request ${ticket.reference} sent.`);
      setForm({ subject: '', orderRef: '', body: '' }); setCreating(false); reload(); setOpenId(ticket.id);
    } catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Help" title="Support" description="Ask Nature Field about an order, a payment or your account. Replies appear here and in your notifications."
        actions={<Button onClick={() => setCreating(true)}><Plus aria-hidden className="size-4" />New request</Button>} />
      <Card padded={false}>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div>
          : data?.tickets.length ? (
            <ul className="divide-y divide-[#F0F1EC]">{data.tickets.map(t => (
              <li key={t.id}><button type="button" onClick={() => setOpenId(t.id)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-[#FAFAF7]">
                <MessageSquare aria-hidden className="size-4 text-[#6F786D]" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#163823]">{t.subject}</span>
                  <span className="block text-xs text-[#6F786D]"><span className="font-mono">{t.reference}</span>{t.orderRef && ` · order ${t.orderRef}`} · updated {formatDate(t.updatedAt, true)}</span></span>
                <StatusBadge status={t.status} label={ticketLabel[t.status]} />
              </button></li>))}</ul>
          ) : <div className="p-5"><Empty icon={LifeBuoy} title="No support requests" text="Start a request and our team will reply here." action={<Button onClick={() => setCreating(true)}>New request</Button>} /></div>}
      </Card>
      <Drawer open={creating} title="New support request" onClose={() => setCreating(false)}
        footer={<><Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button><Button type="submit" form="ticket-form" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button></>}>
        <form id="ticket-form" className="space-y-4" onSubmit={e => void create(e)}>
          <TextInput label="Subject" required minLength={3} maxLength={150} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
          <label className="block text-sm font-medium text-[#2F362F]">Related order (optional)
            <select className="mt-1 w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2.5 text-sm" value={form.orderRef} onChange={e => setForm({ ...form, orderRef: e.target.value })}>
              <option value="">Not about a specific order</option>{orderRefs.map(r => <option key={r}>{r}</option>)}</select></label>
          <TextArea label="How can we help?" required minLength={5} maxLength={3000} rows={6} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} />
        </form>
      </Drawer>
      {openId && <TicketDrawer id={openId} signIn={signIn} onClose={() => { setOpenId(null); reload(); }} />}
    </div>
  );
}

function TicketDrawer({ id, signIn, onClose }: { id: string; signIn: string; onClose: () => void }) {
  const notice = useNotice();
  const { data, error, reload } = useLoad(() => platformApi.ticket(id), [id], signIn);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try { await platformApi.replyTicket(id, reply); setReply(''); reload(); } catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  const t = data?.ticket;
  return (
    <Drawer open title={t?.subject ?? 'Support request'} description={t && <><span className="font-mono">{t.reference}</span> · <StatusBadge status={t.status} label={ticketLabel[t.status]} /></>} onClose={onClose} wide>
      {error ? <ErrorPanel message={error} retry={reload} /> : !t ? <Loading rows={3} /> : (
        <div className="space-y-4">
          <ol className="space-y-3">{t.messages.map(m => (
            <li key={m.id} className={`rounded-2xl p-3 text-sm ${m.fromStaff ? 'mr-8 bg-[#F1F7EE]' : 'ml-8 bg-[#F5F6F1]'}`}>
              <p className="mb-1 text-xs font-semibold text-[#5A6258]">{m.fromStaff ? <Badge tone="green">Nature Field</Badge> : 'You'} · {formatDate(m.createdAt, true)}</p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </li>))}</ol>
          <form className="space-y-2" onSubmit={e => void send(e)}>
            <TextArea label={t.status === 'closed' ? 'Reply to reopen this request' : 'Reply'} required maxLength={3000} rows={4} value={reply} onChange={e => setReply(e.target.value)} />
            <Button type="submit" disabled={busy || !reply.trim()}>{busy ? 'Sending…' : 'Send reply'}</Button>
          </form>
        </div>
      )}
    </Drawer>
  );
}
