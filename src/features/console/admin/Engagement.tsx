import { useState } from 'react';
import { MessageSquare, Users } from 'lucide-react';
import { Button } from '../../../components/ui';
import { ManageButton } from '../AdminConsole';
import { errorText, formatDate, formatMoney, platformApi } from '../api';
import { Card, Drawer, Empty, ErrorPanel, inputClass, Loading, PageHeader, StatusBadge, Table, td, TextArea, th, useDebounced, useLoad, useNotice } from '../kit';

export function CustomersPage() {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const query = useDebounced(q);
  const { data, error, loading, reload } = useLoad(() => platformApi.customers(query), [query]);
  return <div className="space-y-6"><PageHeader eyebrow="People" title="Customers" description="Customer profiles, purchase history and account access." />
    <input aria-label="Search customers" className={inputClass} placeholder="Customer name or email" value={q} onChange={e => setQ(e.target.value)} />
    <Card padded={false}>{error ? <ErrorPanel message={error} retry={reload} /> : loading && !data ? <Loading /> : data?.customers.length ? <Table label="Customers"><thead><tr><th className={th}>Customer</th><th className={th}>Status</th><th className={th}>Orders</th><th className={th}>Order value</th><th className={th}>Joined</th></tr></thead><tbody>{data.customers.map(c => <tr key={c.id}>
      <td className={td}><button type="button" className="font-semibold text-[#285B3B] underline" onClick={() => setSelected(c.id)}>{c.displayName}</button><p className="text-xs">{c.email}</p></td><td className={td}><StatusBadge status={c.active ? 'active' : 'suspended'} /></td><td className={td}>{c.orderCount}</td><td className={td}>{formatMoney(c.orderValueMinor)}</td><td className={td}>{formatDate(c.joinedAt)}</td></tr>)}</tbody></Table> : <div className="p-5"><Empty icon={Users} title="No customers match" /></div>}</Card>
    {selected && <CustomerDrawer id={selected} onClose={() => { setSelected(null); reload(); }} />}
  </div>;
}

function CustomerDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const notice = useNotice();
  const { data, error, reload } = useLoad(() => platformApi.customer(id), [id]);
  const [busy, setBusy] = useState(false);
  const c = data?.customer;
  async function toggle() {
    if (!c || !window.confirm(c.active ? 'Suspend this customer? Existing sessions will be revoked.' : 'Restore this customer’s account access?')) return;
    setBusy(true);
    try { await platformApi.setCustomerActive(id, !c.active); reload(); notice('success', 'Customer access updated.'); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  return <Drawer open title={c?.displayName ?? 'Customer'} onClose={onClose} wide>{error ? <ErrorPanel message={error} retry={reload} /> : !c ? <Loading /> : <div className="space-y-5">
    <Card title="Profile"><p className="text-sm">{c.email}<br />{c.phone || 'No phone added'}<br />Joined {formatDate(c.joinedAt)}</p><div className="mt-3 flex items-center gap-3"><StatusBadge status={c.active ? 'active' : 'suspended'} /><ManageButton disabled={busy} variant="outline" onClick={() => void toggle()}>{c.active ? 'Suspend account' : 'Restore access'}</ManageButton></div></Card>
    <Card title="Saved addresses">{c.addresses.map(a => <p key={a.id} className="mb-2 text-sm">{a.label || a.recipient} · {a.line1}, {a.city}, {a.state}</p>)}{!c.addresses.length && <p className="text-sm text-[#6F786D]">No saved addresses.</p>}</Card>
    <Card title="Purchase history" padded={false}><Table label="Customer orders"><thead><tr><th className={th}>Order</th><th className={th}>Status</th><th className={th}>Total</th></tr></thead><tbody>{c.orders.map(o => <tr key={o.id}><td className={td}>{o.reference}</td><td className={td}><StatusBadge status={o.status} /></td><td className={td}>{formatMoney(o.totalMinor, o.currency)}</td></tr>)}</tbody></Table></Card>
    <Card title="Support history">{c.tickets.map(t => <p key={t.id} className="mb-2 text-sm">{t.reference} · {t.subject} · {t.status}</p>)}{!c.tickets.length && <p className="text-sm text-[#6F786D]">No support requests.</p>}</Card>
  </div>}</Drawer>;
}

export function SupportDeskPage() {
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad(() => platformApi.supportQueue(status), [status]);
  return <div className="space-y-6"><PageHeader eyebrow="Engagement" title="Support desk" description="Customer and distributor requests with persistent conversations and in-app notifications." />
    <select aria-label="Ticket status" className={`${inputClass} sm:max-w-xs`} value={status} onChange={e => setStatus(e.target.value)}><option value="">All requests</option><option value="open">Awaiting reply</option><option value="answered">Answered</option><option value="closed">Closed</option></select>
    <Card padded={false}>{error ? <ErrorPanel message={error} retry={reload} /> : loading && !data ? <Loading /> : data?.tickets.length ? <Table label="Support requests"><thead><tr><th className={th}>Request</th><th className={th}>From</th><th className={th}>Status</th><th className={th}>Updated</th></tr></thead><tbody>{data.tickets.map(t => <tr key={t.id}>
      <td className={td}><button type="button" onClick={() => setSelected(t.id)} className="font-semibold text-[#285B3B] underline">{t.subject}</button><p className="font-mono text-xs">{t.reference}</p></td><td className={td}>{t.user?.name}<p className="text-xs">{t.user?.email} · {t.portal}</p></td><td className={td}><StatusBadge status={t.status} /></td><td className={td}>{formatDate(t.updatedAt, true)}</td></tr>)}</tbody></Table> : <div className="p-5"><Empty icon={MessageSquare} title="No support requests match" /></div>}</Card>
    {selected && <SupportDrawer id={selected} onClose={() => { setSelected(null); reload(); }} />}
  </div>;
}

function SupportDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const notice = useNotice();
  const { data, error, reload } = useLoad(() => platformApi.supportTicket(id), [id]);
  const [reply, setReply] = useState('');
  const [close, setClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = data?.ticket;
  async function send() {
    setBusy(true);
    try { await platformApi.answerTicket(id, reply, close); setReply(''); reload(); notice('success', 'Reply sent.'); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function status(next: 'open' | 'closed') {
    try { await platformApi.setTicketStatus(id, next); reload(); } catch (failure) { notice('error', errorText(failure)); }
  }
  return <Drawer open title={t?.subject ?? 'Support request'} onClose={onClose} wide>{error ? <ErrorPanel message={error} retry={reload} /> : !t ? <Loading /> : <div className="space-y-4">
    <p className="text-sm">{t.reference} · {t.user?.email} · {t.portal}{t.orderRef && ` · order ${t.orderRef}`} · <StatusBadge status={t.status} /></p>
    <ol className="space-y-3">{t.messages.map(m => <li key={m.id} className={`rounded-xl p-3 text-sm ${m.fromStaff ? 'ml-8 bg-[#F1F7EE]' : 'mr-8 bg-white ring-1 ring-[#E4E5DC]'}`}><p className="mb-1 text-xs font-semibold">{m.fromStaff ? 'Nature Field' : t.user?.name} · {formatDate(m.createdAt, true)}</p><p className="whitespace-pre-wrap">{m.body}</p></li>)}</ol>
    <TextArea label="Reply to customer / distributor" required maxLength={3000} rows={4} value={reply} onChange={e => setReply(e.target.value)} /><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={close} onChange={e => setClose(e.target.checked)} />Close after replying</label>
    <div className="flex gap-2"><ManageButton disabled={busy || !reply.trim()} onClick={() => void send()}>Send reply</ManageButton><ManageButton variant="outline" disabled={busy} onClick={() => void status(t.status === 'closed' ? 'open' : 'closed')}>{t.status === 'closed' ? 'Reopen request' : 'Close request'}</ManageButton><Button variant="ghost" onClick={onClose}>Done</Button></div>
  </div>}</Drawer>;
}
