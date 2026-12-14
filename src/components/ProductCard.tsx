import { ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import {
  formatNgn,
  getDefaultVariant,
  getStartingPriceNgn,
  isProductAvailable,
} from '../utils/commerce';
import { Button } from './ui';

export function ProductCard({
  product,
  onOpen,
  onAddToCart,
  orderingEnabled,
  pendingVariantId,
}: {
  product: Product;
  onOpen: (slug: string) => void;
  onAddToCart: (productId: string, variantId: string) => void;
  orderingEnabled: boolean;
  pendingVariantId?: string | null;
}) {
  const available = isProductAvailable(product);
  const defaultVariant = product.variants.length ? getDefaultVariant(product) : undefined;
  const priced = product.variants.some(v => v.retailAvailable !== false);
  const price = getStartingPriceNgn(product);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_1px_2px_rgba(40,43,36,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_4px_12px_rgba(40,43,36,0.10)]">
      <button
        type="button"
        onClick={() => onOpen(product.slug)}
        className="relative flex aspect-[4/3] w-full items-center justify-center bg-[#F5F1E5] p-4 overflow-hidden text-left cursor-pointer"
      >
        <img
          src={product.image}
          alt={product.isIllustrativeAsset ? `${product.name} official Nature Field product pack shot` : product.name}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg';
          }}
          className="h-full w-auto max-w-full rounded-xl object-contain shadow-xs ring-1 ring-black/8 transition-transform duration-300 group-hover:scale-[1.04]"
          loading="lazy"
        />
        {!available && (
          <span className="absolute top-3 left-3 rounded-md border border-[#E4E5DC] bg-[#FFFEFA]/95 px-2.5 py-0.5 text-[11px] font-medium text-[#5A6258]">
            Out of stock
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
          {product.category}
        </p>
        <button
          type="button"
          onClick={() => onOpen(product.slug)}
          className="mt-1 text-left font-semibold text-[15px] leading-snug text-[#1D472D] hover:text-[#285B3B] line-clamp-2 cursor-pointer"
        >
          {product.name}
        </button>
        <p className="mt-1 text-xs text-[#5A6258] line-clamp-2 flex-1">
          {product.shortSummary}
        </p>

        <div className="mt-3 pt-3 border-t border-[#F0EFE8] flex items-center justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold text-[#1D472D] tabular-nums font-mono">
              {priced ? formatNgn(price) : 'Not sold online'}
            </p>
            <p className="text-[11px] text-[#5A6258]">
              {defaultVariant?.sizeText ?? 'No active options'} · Catalogue availability
            </p>
          </div>
          {available && orderingEnabled && defaultVariant ? (
            <Button
              size="sm"
              onClick={() => onAddToCart(product.id, defaultVariant.id)}
              aria-label={`Add ${product.name} to cart`}
              disabled={pendingVariantId === defaultVariant.id}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add</span>
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => onOpen(product.slug)}>
              Details
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
