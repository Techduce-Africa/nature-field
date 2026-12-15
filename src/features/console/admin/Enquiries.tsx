import { useState } from 'react';
import { Mail, MailOpen, Archive, Inbox } from 'lucide-react';
import { isDeveloperPreview } from '../../../app/router';
import { Button } from '../../../components/ui';
import { errorText, platformApi, type ContactEntry, type ContactStatus } from '../api';
import { Badge, Drawer, Empty, ErrorPanel, Loading, PageHeader, Select, Table, td, th, useLoad, useNotice, type Tone } from '../kit';

const statusTone: Record<ContactStatus, Tone> = { new: 'green', read: 'amber', archived: 'grey' };
const statusLabel: Record<ContactStatus, string> = { new: 'New', read: 'Read', archived: 'Archived' };

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function EnquiriesPage() {
  const sim = isDeveloperPreview(window.location.search);
  const [filter, setFilter] = useState<ContactStatus | ''>('');
  const { data, error, loading, reload } = useLoad(
    () => sim ? Promise.resolve({ entries: [] as ContactEntry[] }) : platformApi.enquiries(filter || undefined),
    [filter, sim],
  );
  const [selected, setSelected] = useState<ContactEntry | null>(null);
  const notice = useNotice();
  const [busy, setBusy] = useState('');

  async function updateStatus(entry: ContactEntry, status: ContactStatus) {
    setBusy(entry.id);
    try {
      await platformApi.updateEnquiry(entry.id, status);
      reload();
      if (selected?.id === entry.id) setSelected({ ...entry, status });
      notice('success', `Marked as ${statusLabel[status].toLowerCase()}.`);
    } catch (failure) {
      notice('error', errorText(failure, 'Could not update status.'));
    } finally {
      setBusy('');
    }
  }

  async function open(entry: ContactEntry) {
    setSelected(entry);
    if (entry.status === 'new') await updateStatus(entry, 'read');
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Support" title="Enquiries" description="Contact form submissions from visitors and customers." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-48">
          <Select label="Filter" value={filter} onChange={e => setFilter(e.target.value as ContactStatus | '')}>
            <option value="">All enquiries</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="archived">Archived</option>
          </Select>
        </div>
        <Button variant="outline" size="sm" onClick={reload}>Refresh</Button>
      </div>
      {error && <ErrorPanel message={error} retry={reload} />}
      {loading && <Loading rows={5} />}
      {!loading && !error && data && (
        data.entries.length === 0
          ? <Empty icon={Inbox} title="No enquiries yet" text={sim ? 'Contact form submissions from visitors will appear here.' : filter ? `No ${filter} enquiries.` : 'No contact submissions yet.'} />
          : <Table label="Contact enquiries">
              <thead>
                <tr>
                  <th className={th}>From</th>
                  <th className={th}>Subject</th>
                  <th className={th}>Status</th>
                  <th className={th}>Date</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {data.entries.map(entry => (
                  <tr key={entry.id} className="cursor-pointer hover:bg-[#F9FAF5]" onClick={() => void open(entry)}>
                    <td className={td}>
                      <p className="font-medium">{entry.name}</p>
                      <p className="text-xs text-[#5A6258]">{entry.email}</p>
                    </td>
                    <td className={td}><span className="line-clamp-1">{entry.subject}</span></td>
                    <td className={td}><Badge tone={statusTone[entry.status]}>{statusLabel[entry.status]}</Badge></td>
                    <td className={`${td} text-xs whitespace-nowrap text-[#5A6258]`}>{formatDate(entry.createdAt)}</td>
                    <td className={td} onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1">
                        {entry.status !== 'read' && (
                          <button title="Mark read" disabled={busy === entry.id}
                            className="rounded p-1.5 text-[#5A6258] hover:bg-[#E4E5DC] hover:text-[#1D472D]"
                            onClick={() => void updateStatus(entry, 'read')}>
                            <MailOpen aria-hidden className="size-4" />
                          </button>
                        )}
                        {entry.status !== 'archived' && (
                          <button title="Archive" disabled={busy === entry.id}
                            className="rounded p-1.5 text-[#5A6258] hover:bg-[#E4E5DC] hover:text-[#1D472D]"
                            onClick={() => void updateStatus(entry, 'archived')}>
                            <Archive aria-hidden className="size-4" />
                          </button>
                        )}
                        {entry.status === 'archived' && (
                          <button title="Restore" disabled={busy === entry.id}
                            className="rounded p-1.5 text-[#5A6258] hover:bg-[#E4E5DC] hover:text-[#1D472D]"
                            onClick={() => void updateStatus(entry, 'read')}>
                            <Mail aria-hidden className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.subject ?? ''} description={selected ? `From ${selected.name}` : ''}>
        {selected && (
          <div className="space-y-5 p-5">
            <div className="rounded-xl bg-[#F5F6F1] p-4 text-sm space-y-2">
              <p><span className="text-[#5A6258]">From: </span><span className="font-medium">{selected.name}</span> &lt;{selected.email}&gt;</p>
              <p><span className="text-[#5A6258]">Date: </span>{formatDate(selected.createdAt)}</p>
              <p className="flex items-center gap-2"><span className="text-[#5A6258]">Status: </span><Badge tone={statusTone[selected.status]}>{statusLabel[selected.status]}</Badge></p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5A6258]">Message</p>
              <p className="text-sm leading-7 text-[#2F362F] whitespace-pre-wrap">{selected.message}</p>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[#E4E5DC] pt-4">
              <a href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#285B3B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D472D]">
                <Mail aria-hidden className="size-4" /> Reply by email
              </a>
              {selected.status !== 'archived'
                ? <Button variant="outline" size="sm" loading={busy === selected.id} onClick={() => void updateStatus(selected, 'archived')}>Archive</Button>
                : <Button variant="outline" size="sm" loading={busy === selected.id} onClick={() => void updateStatus(selected, 'read')}>Restore</Button>}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
