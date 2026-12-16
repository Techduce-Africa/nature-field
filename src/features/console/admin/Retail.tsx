import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ClipboardList, MessageCircle, Search, Upload, X } from 'lucide-react';
import { Button } from '../../../components/ui';
import { ManageButton, useConsole } from '../AdminConsole';
import { errorText, formatDate, formatMoney, fromMinor, paymentMethodLabel, platformApi, retailStatusLabel, toMinor, type PaymentProof, type RetailStatus } from '../api';
import { Card, Drawer, Empty, ErrorPanel, inputClass, Loading, PageHeader, StatusBadge, Table, td, TextArea, TextInput, th, Toggle, useDebounced, useLoad, useNotice } from '../kit';

export function RetailOrdersPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const query = useDebounced(q);
  const { data, error, loading, reload } = useLoad(() => platformApi.retailOrders({ q: query, status }), [query, status]);
  return <div className="space-y-6">
    <PageHeader eyebrow="Commerce" title="Retail orders" description="Payment confirmation, preparation, shipping and delivery for customer orders." />
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1"><span className="sr-only">Search retail orders</span><Search aria-hidden className="absolute left-3 top-3 size-4 text-[#8A9186]" /><input className={`${inputClass} pl-9`} placeholder="Order reference, customer or email" value={q} onChange={e => setQ(e.target.value)} /></label>
      <select aria-label="Order status" className={`${inputClass} sm:w-56`} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(retailStatusLabel).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
    </div>
    <Card padded={false}>{error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <Loading /> : data?.orders.length ?
      <Table label="Retail orders"><thead><tr><th className={th}>Reference</th><th className={th}>Customer</th><th className={th}>Order / payment</th><th className={`${th} text-right`}>Total</th><th className={th}>Placed</th></tr></thead><tbody>{data.orders.map(o => <tr key={o.id}>
        <td className={td}><button type="button" className="font-mono text-xs font-semibold text-[#285B3B] underline" onClick={() => setSelected(o.id)}>{o.reference}</button></td><td className={td}>{o.customer?.displayName}<p className="text-xs text-[#6F786D]">{o.customer?.user.email}</p></td>
        <td className={td}><StatusBadge status={o.status} label={retailStatusLabel[o.status]} /><p className="mt-1 text-xs">{paymentMethodLabel[o.paymentMethod] ?? o.paymentMethod} · <StatusBadge status={o.paymentStatus} /></p></td>
        <td className={`${td} text-right tabular-nums`}>{formatMoney(o.totalMinor, o.currency)}</td><td className={`${td} text-xs`}>{formatDate(o.createdAt, true)}</td></tr>)}</tbody></Table> : <div className="p-5"><Empty icon={ClipboardList} title="No retail orders match" /></div>}
    </Card>
    {selected && <RetailOrderDrawer id={selected} onClose={() => { setSelected(null); reload(); }} />}
  </div>;
}

function WhatsAppPaymentCard({ id, proof, onDone }: { id: string; proof: PaymentProof | null; onDone: () => void }) {
  const notice = useNotice();
  const [bankName, setBankName] = useState('');
  const [note, setNote] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(proof?.receiptDataUrl ?? null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { notice('error', 'Receipt must be under 2 MB.'); return; }
    setReceiptFile(file);
    const reader = new FileReader();
    reader.onload = ev => setPreviewUrl(ev.target?.result as string);
    reader.readAsDataURL(file);
  }

  async function verify() {
    if (!bankName.trim()) { notice('error', 'Enter the bank name.'); return; }
    setBusy(true);
    try {
      let receiptMime: string | undefined;
      let receiptData: string | undefined;
      if (receiptFile) {
        receiptMime = receiptFile.type;
        const ab = await receiptFile.arrayBuffer();
        receiptData = btoa(String.fromCharCode(...new Uint8Array(ab)));
      }
      await platformApi.verifyWhatsAppPayment(id, { bankName: bankName.trim(), note: note.trim() || undefined, receiptMime, receiptData });
      notice('success', 'Payment verified. Order marked as paid.');
      onDone();
    } catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }

  return (
    <Card title="Verify WhatsApp payment">
      {proof && (
        <div className="mb-4 rounded-lg border border-[#B7E4C7] bg-[#ECFDF3] p-3 text-xs text-[#156839] space-y-1">
          <p className="font-semibold">Payment already verified · {proof.bankName}</p>
          <p className="whitespace-pre-wrap text-[#285B3B]">{proof.note}</p>
          {proof.hasReceipt && proof.receiptDataUrl && (
            <a href={proof.receiptDataUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block underline font-medium">View receipt</a>
          )}
        </div>
      )}
      {!proof && (
        <div className="space-y-3">
          <TextInput label="Bank name *" maxLength={100} value={bankName} onChange={e => setBankName(e.target.value)} placeholder="e.g. GTBank, Zenith, Access" />
          <TextArea label="Note (optional)" maxLength={500} rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Any additional details" />
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#3D433C]">Payment receipt (optional, max 2 MB)</p>
            {previewUrl ? (
              <div className="relative inline-block">
                {previewUrl.startsWith('data:image') ? (
                  <img src={previewUrl} alt="Receipt preview" className="max-h-40 rounded-lg border border-[#E4E5DC] object-contain" />
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] px-3 py-2 text-xs">{receiptFile?.name ?? 'Receipt attached'}</div>
                )}
                <button type="button" onClick={() => { setReceiptFile(null); setPreviewUrl(null); if (fileRef.current) fileRef.current.value = ''; }}
                  className="absolute -right-2 -top-2 rounded-full bg-white border border-[#E4E5DC] p-0.5 text-[#A32A24] hover:bg-[#FDF0EF]" aria-label="Remove receipt">
                  <X className="size-3" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 rounded-lg border border-dashed border-[#CFD2C4] px-3 py-2 text-xs text-[#5A6258] hover:border-[#285B3B] hover:text-[#285B3B]">
                <Upload className="size-3.5" />Upload receipt image or PDF
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={handleFile} />
          </div>
          <p className="text-[11px] text-[#6A4305]">An audit note will be appended automatically with your name, the bank, and the timestamp.</p>
          <Button disabled={busy || !bankName.trim()} onClick={() => void verify()}>
            <MessageCircle className="size-4" />Verify payment received
          </Button>
        </div>
      )}
    </Card>
  );
}

function RetailOrderDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const notice = useNotice();
  const canPay = useConsole().can('payments.manage');
  const { data, error, reload } = useLoad(() => platformApi.retailOrder(id), [id]);
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [busy, setBusy] = useState(false);
  async function transition(to: Exclude<RetailStatus, 'pending_payment' | 'paid'>) {
    setBusy(true);
    try { await platformApi.transitionRetailOrder(id, { to, note, trackingNumber: tracking || undefined }); notice('success', 'Order updated.'); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function payment(status: 'paid' | 'refunded') {
    if (!window.confirm(status === 'paid' ? 'Confirm you have received this payment in full. This records a real payment; it does not collect money.' : 'Confirm the refund has actually been sent. This only records the refund.')) return;
    setBusy(true);
    try { await platformApi.recordRetailPayment(id, { status, providerRef: paymentRef, note }); setPaymentRef(''); notice('success', 'Payment record saved.'); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  const o = data?.order;
  const isWhatsApp = o?.paymentMethod === 'whatsapp';
  return <Drawer open title={o?.reference ?? 'Retail order'} onClose={onClose} wide>
    {error ? <ErrorPanel message={error} retry={reload} /> : !o || !data ? <Loading /> : <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3"><StatusBadge status={o.status} label={retailStatusLabel[o.status]} /><StatusBadge status={o.paymentStatus} /><strong>{formatMoney(o.totalMinor, o.currency)}</strong></div>
      <div className="grid gap-4 sm:grid-cols-2"><Card title="Customer"><p className="text-sm">{o.customer?.displayName}<br />{o.customer?.user.email}<br />{o.customer?.phone}</p></Card><Card title="Delivery address"><p className="text-sm">{o.shippingAddress.recipient}<br />{o.shippingAddress.line1}<br />{o.shippingAddress.line2}<br />{o.shippingAddress.city}, {o.shippingAddress.state}<br />{o.shippingAddress.phone}</p></Card></div>
      <Table label="Retail order items"><thead><tr><th className={th}>Product</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-right`}>Total</th></tr></thead><tbody>{o.lines.map(l => <tr key={l.id}><td className={td}>{l.productName}<p className="font-mono text-xs">{l.variantName} · {l.sku}</p></td><td className={`${td} text-right`}>{l.quantity}</td><td className={`${td} text-right`}>{formatMoney(l.lineTotalMinor, o.currency)}</td></tr>)}</tbody></Table>
      <p className="text-sm">Subtotal {formatMoney(o.subtotalMinor, o.currency)} + delivery {formatMoney(o.shippingMinor, o.currency)}</p>
      {o.note && <Card title="Customer note"><p className="text-sm">{o.note}</p></Card>}
      {o.staffNote && <Card title="Staff note"><p className="text-sm whitespace-pre-wrap">{o.staffNote}</p></Card>}
      <Card title="Process order"><div className="space-y-3"><TextArea label="Customer-visible note" maxLength={500} value={note} onChange={e => setNote(e.target.value)} /><TextInput label="Tracking number" maxLength={80} value={tracking || o.trackingNumber} onChange={e => setTracking(e.target.value)} />
        <div className="flex flex-wrap gap-2">{data.next.filter((s): s is Exclude<RetailStatus, 'paid' | 'pending_payment'> => s !== 'paid' && s !== 'pending_payment').map(s => <ManageButton key={s} disabled={busy || (s === 'cancelled' && !note.trim())} variant={s === 'cancelled' ? 'outline' : 'primary'} onClick={() => void transition(s)}>{retailStatusLabel[s]}</ManageButton>)}</div>
        {!data.next.length && <p className="text-sm text-[#6F786D]">No further order transitions are available.</p>}</div></Card>
      {isWhatsApp && canPay && (
        <WhatsAppPaymentCard id={id} proof={data.proof} onDone={reload} />
      )}
      {!isWhatsApp && <Card title="Payment records"><p className="mb-3 text-sm">{paymentMethodLabel[o.paymentMethod] ?? o.paymentMethod} · {o.paymentStatus}</p>
        <ul className="space-y-2 text-xs">{data.payments.map(p => <li key={p.id}>{formatMoney(p.amountMinor, p.currency)} · {p.status} · {p.providerRef || 'No external reference'} · {formatDate(p.createdAt, true)}</li>)}</ul>
        {canPay && ((o.paymentStatus === 'awaiting' && o.status !== 'cancelled') || (o.paymentStatus === 'paid' && o.status === 'cancelled')) && <div className="mt-4 space-y-3">
          <TextInput label="Bank / receipt reference" maxLength={120} value={paymentRef} onChange={e => setPaymentRef(e.target.value)} />
          <p className="text-xs text-[#6A4305]">Record only money actually received or refunded. This does not execute a bank transaction.</p>
          <Button disabled={busy} onClick={() => void payment(o.paymentStatus === 'paid' ? 'refunded' : 'paid')}>{o.paymentStatus === 'paid' ? 'Record refund' : 'Confirm payment received'}</Button>
        </div>}
      </Card>}
      <Card title="Stock movement"><ul className="space-y-1 text-xs">{data.movements.map(m => <li key={m.id}>{m.type} · {m.quantity} units · on hand {m.onHandAfter}, reserved {m.reservedAfter} · {formatDate(m.createdAt, true)}</li>)}</ul></Card>
    </div>}
  </Drawer>;
}

export function StoreSettingsPage() {
  const { data, error, loading, reload } = useLoad(() => platformApi.retailSettings(), []);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  return <SettingsForm initial={data.settings} saved={reload} />;
}

const DEFAULT_TEMPLATE = `Hi! I'd like to confirm my Nature Field order 🌿

*Reference:* {reference}
*Items:*
{items}

*Total:* {total}

Please confirm receipt. Thank you!`;

function SettingsForm({ initial, saved }: { initial: Awaited<ReturnType<typeof platformApi.retailSettings>>['settings']; saved: () => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [shipping, setShipping] = useState(fromMinor(initial.flatShippingMinor));
  const [freeFrom, setFreeFrom] = useState(fromMinor(initial.freeShippingFromMinor));
  const [bank, setBank] = useState(initial.bankTransferEnabled);
  const [details, setDetails] = useState(initial.bankTransferDetails);
  const [cod, setCod] = useState(initial.payOnDeliveryEnabled);
  const [checkoutMode, setCheckoutMode] = useState<'gateway' | 'whatsapp' | 'hybrid'>(
    (initial.checkoutMode as 'gateway' | 'whatsapp' | 'hybrid') || 'gateway'
  );
  const [waNumber, setWaNumber] = useState(initial.whatsappNumber || '');
  const [waEnabled, setWaEnabled] = useState(initial.whatsappEnabled || false);
  const [waTemplate, setWaTemplate] = useState(initial.whatsappTemplate || DEFAULT_TEMPLATE);
  const [waConfirmed, setWaConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const showWhatsApp = checkoutMode === 'whatsapp' || checkoutMode === 'hybrid';
  const numberChanged = waNumber !== initial.whatsappNumber;

  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const flatShippingMinor = toMinor(shipping), freeShippingFromMinor = toMinor(freeFrom);
      if (Number.isNaN(flatShippingMinor) || Number.isNaN(freeShippingFromMinor)) throw new Error('Enter valid delivery amounts.');
      if (showWhatsApp && waEnabled && !waNumber.trim()) throw new Error('Enter the WhatsApp business number before enabling it.');
      if (showWhatsApp && numberChanged && !waConfirmed) throw new Error('Confirm that this is your WhatsApp business number before saving.');
      await platformApi.saveRetailSettings({
        enabled, flatShippingMinor, freeShippingFromMinor,
        bankTransferEnabled: bank, bankTransferDetails: details, payOnDeliveryEnabled: cod,
        checkoutMode, whatsappNumber: waNumber.trim(), whatsappEnabled: waEnabled,
        whatsappTemplate: waTemplate.trim() || DEFAULT_TEMPLATE,
      });
      notice('success', 'Store settings saved.'); setWaConfirmed(false); saved();
    } catch (failure) { notice('error', failure instanceof Error ? failure.message : errorText(failure)); } finally { setBusy(false); }
  }

  return <div className="space-y-6">
    <PageHeader eyebrow="Commerce" title="Store settings" description="Business-approved retail delivery and payment rules. Blank delivery fees keep checkout unavailable; zero explicitly enables free delivery." />
    <Card><form className="max-w-2xl space-y-5" onSubmit={e => void save(e)}><fieldset disabled={!canManage || busy} className="space-y-5">
      <Toggle label="Online ordering enabled" checked={enabled} onChange={setEnabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Flat delivery fee (₦)" type="number" min="0" step="0.01" value={shipping} onChange={e => setShipping(e.target.value)} />
        <TextInput label="Free delivery from (₦, optional)" type="number" min="0" step="0.01" value={freeFrom} onChange={e => setFreeFrom(e.target.value)} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#3D433C]">Checkout mode</label>
        <select className={inputClass} value={checkoutMode} onChange={e => setCheckoutMode(e.target.value as 'gateway' | 'whatsapp' | 'hybrid')}>
          <option value="gateway">Payment gateway only (bank transfer / pay on delivery)</option>
          <option value="whatsapp">WhatsApp only</option>
          <option value="hybrid">Hybrid (gateway + WhatsApp)</option>
        </select>
        <p className="mt-1 text-xs text-[#5A6258]">Controls which payment options customers see at checkout.</p>
      </div>
      {(checkoutMode === 'gateway' || checkoutMode === 'hybrid') && <>
        <Toggle label="Bank transfer enabled" checked={bank} onChange={setBank} />
        <TextArea label="Bank transfer instructions" required={bank} maxLength={1000} value={details} onChange={e => setDetails(e.target.value)} />
        <Toggle label="Pay on delivery enabled" checked={cod} onChange={setCod} description="Staff record actual cash receipt. No online payment gateway is configured." />
      </>}
      {showWhatsApp && <div className="space-y-4 rounded-xl border border-[#D4E8D0] bg-[#F4FBF4] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1D472D]">
          <MessageCircle className="size-4" />WhatsApp checkout
        </div>
        <Toggle label="WhatsApp checkout enabled" checked={waEnabled} onChange={setWaEnabled} description="Show WhatsApp as a payment option to customers." />
        <TextInput label="WhatsApp business number (with country code)" maxLength={20} value={waNumber}
          onChange={e => { setWaNumber(e.target.value); setWaConfirmed(false); }}
          placeholder="e.g. 2348012345678" />
        {initial.whatsappConfirmedAt && !numberChanged && (
          <p className="text-xs text-[#285B3B]">Number confirmed on {new Date(initial.whatsappConfirmedAt).toLocaleDateString('en-GB')}.</p>
        )}
        {numberChanged && (
          <label className="flex items-start gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={waConfirmed} onChange={e => setWaConfirmed(e.target.checked)} className="mt-0.5 accent-[#285B3B]" />
            <span>I confirm that <strong>{waNumber}</strong> is our Nature Field business WhatsApp number and customers will be directed there to confirm orders.</span>
          </label>
        )}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3D433C]">Message template</label>
          <textarea className={`${inputClass} min-h-[120px] font-mono text-xs`} maxLength={2000} value={waTemplate} onChange={e => setWaTemplate(e.target.value)} />
          <p className="mt-1 text-xs text-[#5A6258]">Variables: <code>{'{reference}'}</code>, <code>{'{items}'}</code>, <code>{'{subtotal}'}</code>, <code>{'{total}'}</code></p>
        </div>
      </div>}
    </fieldset><ManageButton type="submit" disabled={busy}>Save store settings</ManageButton></form></Card>
  </div>;
}
