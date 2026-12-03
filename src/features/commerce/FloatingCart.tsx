import { useMemo, useRef, type RefObject } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { calculateCartSummary, formatNgn } from '../../utils/commerce';

const quantityButtonClass = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-[#1D472D] hover:bg-[#F5F1E5]';
const productImageFallback = '/assets/revamp/nf-product-image-gap.svg';

export function FloatingCart({ headerBag }: { headerBag: RefObject<HTMLButtonElement | null> }) {
  const { cart, products, updateCartQuantity, removeFromCart } = useAppState();
  const { navigate } = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { lines, itemCount, subtotalNgn } = useMemo(() => calculateCartSummary(cart, products), [cart, products]);
  const subtotal = formatNgn(subtotalNgn);
  const itemLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

  return (
    <>
      {itemCount > 0 && (
        <button
          ref={trigger}
          type="button"
          className="floating-cart-trigger fixed z-40 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#BDA977]/75 bg-[#1D472D] px-3 text-sm text-[#FFFEFA] shadow-lg shadow-[#172E20]/25 transition-colors hover:bg-[#163823] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C7441] sm:px-4"
          aria-label={`Open mini-cart, ${itemLabel}, subtotal ${subtotal}`}
          aria-haspopup="dialog"
          aria-controls="storefront-mini-cart"
          onClick={() => dialog.current?.showModal()}
        >
          <ShoppingBag size={17} aria-hidden="true" />
          <span className="rounded-full bg-[#F5F1E5] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[#1D472D]">{itemCount}</span>
          <span className="border-l border-[#BDA977]/60 pl-2 font-semibold tabular-nums">{subtotal}</span>
        </button>
      )}
      <dialog
        ref={dialog}
        id="storefront-mini-cart"
        aria-labelledby="mini-cart-title"
        className="mini-cart-dialog border border-[#DAD3BE] bg-[#FFFEFA] text-[#1D472D] shadow-2xl backdrop:bg-[#11261A]/55"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => (trigger.current ?? headerBag.current)?.focus({ preventScroll: true })}
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DFD7C2] bg-[#F5F1E5] px-4 py-3 sm:px-5">
            <h2 id="mini-cart-title" className="font-editorial text-3xl font-semibold">Your shopping bag</h2>
            <button ref={closeButton} type="button" className={quantityButtonClass} aria-label="Close mini-cart" onClick={() => dialog.current?.close()}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5">
            {lines.length > 0 ? (
              <ul aria-label="Bag items" className="divide-y divide-[#E4E5DC]">
                {lines.map(({ product, variant, quantity, lineTotalNgn }) => {
                  const lineLabel = `${product.name}, ${variant.label}`;
                  return (
                    <li key={`${product.id}-${variant.id}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-3 py-3">
                      <img
                        src={product.image}
                        alt=""
                        className="aspect-square w-full rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] object-contain p-1"
                        onError={(event) => {
                          const image = event.currentTarget;
                          if (image.getAttribute('src') !== productImageFallback) image.src = productImageFallback;
                        }}
                      />
                      <div>
                        <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{product.name}</h3>
                        <p className="mt-0.5 text-xs text-[#5A6258]">{variant.label} &middot; {formatNgn(lineTotalNgn)}</p>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                          <div className="inline-flex items-center rounded-xl border border-[#DAD3BE]" role="group" aria-label={`Quantity for ${lineLabel}`}>
                            <button type="button" className={quantityButtonClass} aria-label={`Decrease quantity for ${lineLabel}`} onClick={() => {
                              if (quantity === 1) closeButton.current?.focus();
                              updateCartQuantity(product.id, variant.id, quantity - 1);
                            }}>
                              <Minus size={14} aria-hidden="true" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-semibold tabular-nums">{quantity}</span>
                            <button type="button" className={quantityButtonClass} aria-label={`Increase quantity for ${lineLabel}`} onClick={() => updateCartQuantity(product.id, variant.id, quantity + 1)}>
                              <Plus size={14} aria-hidden="true" />
                            </button>
                          </div>
                          <button type="button" className="min-h-11 cursor-pointer rounded px-1 text-xs font-medium text-[#5A6258] underline underline-offset-2 hover:text-[#1D472D]" aria-label={`Remove ${lineLabel}`} onClick={() => {
                            closeButton.current?.focus();
                            removeFromCart(product.id, variant.id);
                          }}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="py-6 text-sm text-[#5A6258]">Your shopping bag is empty.</p>}
          </div>

          <footer className="shrink-0 space-y-3 border-t border-[#DFD7C2] bg-[#F5F1E5] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
            <div className="flex flex-wrap justify-between gap-x-3 text-sm font-semibold" role="status" aria-atomic="true">
              <span>Subtotal <span className="font-normal text-[#5A6258]">({itemLabel})</span></span>
              <span className="tabular-nums">{subtotal}</span>
            </div>
            {itemCount > 0 ? (
              <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
                Proceed to Checkout <ArrowRight size={16} aria-hidden="true" />
              </Button>
            ) : (
              <Button size="lg" variant="outline" className="w-full" onClick={() => dialog.current?.close()}>Continue shopping</Button>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}
