import { useMemo, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { formatNgn, getDefaultVariant, getStartingPriceNgn, isProductAvailable } from '../../utils/commerce';
import { platformApi, isStatus } from '../console/api';
import './home.css';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;
declare const __NF_CONNECTED__: boolean;

const CATEGORIES = [
  { name: 'Hair Shampoo', route: 'Hair Shampoo', image: '/assets/catalog/shampoo.jpg', description: 'A thoughtful start to washday.' },
  { name: 'Hair Conditioner', route: 'Hair Conditioner', image: '/assets/catalog/mentholated-conditioner.jpg', description: 'Care for softness and manageability.' },
  { name: 'Hair Cream', route: 'Hair Cream', image: '/assets/catalog/herbal-cream.jpg', description: 'Everyday care for hair and scalp.' },
  { name: 'Organic', route: 'Organic', image: '/assets/catalog/miracle-oil.jpg', description: 'Botanical care for hair and scalp.' },
  { name: 'Styling Gel', route: 'Styling & Care', image: '/assets/catalog/styling-gel.jpg', description: 'A finishing touch for your style.' },
];

const HERO_IMAGES = [
  { src: '/assets/revamp/hero-afro.jpg', description: 'Black woman with natural afro hair smiling' },
  { src: '/assets/revamp/campaign-braids.jpg', description: 'Black woman with braids' },
  { src: '/assets/revamp/hero-natural-hair.jpg', description: 'Black woman with natural textured hair' },
  { src: '/assets/revamp/nf-source-team.jpg', description: 'Three Black women with natural afro hair' },
];

const FAQS = [
  {
    question: 'Are Nature Field products suitable for relaxed hair?',
    answer: 'Several products are suitable for natural, treated or relaxed hair. Check the suitable-for and variant information on each product page.',
  },
  {
    question: 'Do you ship outside Lagos?',
    answer: 'Online ordering is not available, and delivery coverage or timing has not been confirmed. Contact Nature Field directly for current information.',
  },
  {
    question: 'What ingredients do Nature Field products use?',
    answer: 'Nature Field uses botanical ingredients selected for each formula. The complete approved ingredient list for every product will be shown once client confirmation is complete.',
  },
  {
    question: 'How long should I use a product before judging results?',
    answer: 'Use time varies by product and hair condition. Follow the label and usage guidance for the selected product. Individual experience varies.',
  },
];

export function HomePage() {
  const { navigate, pathname } = useRouter();
  const { products, addToCart, pushToast, simulation } = useAppState();
  const orderingEnabled = __NF_DEMO__ || (__NF_INSPECTOR__ && simulation) || __NF_CONNECTED__;

  async function handleAddToCart(productId: string, variantId: string, slug: string) {
    if (__NF_CONNECTED__) {
      try {
        const current = await platformApi.retailCart();
        const existing = current.lines.find(l => l.variantId === variantId)?.quantity ?? 0;
        await platformApi.setRetailCart(variantId, existing + 1);
        pushToast('Added to your shopping bag', 'success');
      } catch (failure) {
        if (isStatus(failure, 401) || isStatus(failure, 403))
          navigate(`/account/auth?view=sign-in&next=${encodeURIComponent('/product/' + slug)}`);
        else pushToast('Could not add to bag. Please try again.', 'danger');
      }
    } else {
      addToCart(productId, variantId, 1);
    }
  }
  const [openFaq, setOpenFaq] = useState(0);
  const [leadEmail, setLeadEmail] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [activeProduct, setActiveProduct] = useState(0);
  const [heroImage, setHeroImage] = useState(0);
  const [loadedImages, setLoadedImages] = useState<number[]>([]);
  const [failedImages, setFailedImages] = useState<number[]>([]);
  const productRail = useRef<HTMLDivElement>(null);

  const publishedProducts = products.filter((product) => product.published);
  const selectedProducts = publishedProducts.filter((product) => product.featured);
  const featuredProducts = (selectedProducts.length ? selectedProducts : publishedProducts).slice(0, 8);

  const washDayShampoos = publishedProducts.filter(p => p.category === 'Hair Shampoo').slice(0, 2);
  const washDayConditioners = publishedProducts.filter(p => p.category === 'Hair Conditioner').slice(0, 2);
  const washDayProducts = [...washDayShampoos, ...washDayConditioners];
  const scalpCareProducts = publishedProducts.filter(p => p.category === 'Hair Cream' || p.category === 'Organic').slice(0, 4);
  const stylingGelProduct = publishedProducts.find(p => p.category === 'Styling Gel' || p.name.toLowerCase().includes('styling gel'));

  const categoryData = useMemo(() => {
    return CATEGORIES.map(cat => {
      const catProds = publishedProducts.filter(p => p.category === cat.name);
      const startingPrice = catProds.length
        ? Math.min(...catProds.map(p => getStartingPriceNgn(p) || Infinity).filter(v => isFinite(v)))
        : null;
      return { ...cat, count: catProds.length, startingPrice: startingPrice && isFinite(startingPrice) ? startingPrice : null };
    });
  }, [publishedProducts]);

  useEffect(() => {
    if (failedImages.includes(heroImage) && loadedImages.length) setHeroImage(loadedImages[0]);
  }, [failedImages, heroImage, loadedImages]);

  useEffect(() => {
    if (HERO_IMAGES.length <= 1) return;
    const timer = setInterval(() => setHeroImage(i => (i + 1) % HERO_IMAGES.length), 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.nf-home [data-home-reveal]'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const updateActiveProduct = () => {
    const rail = productRail.current;
    if (!rail) return;
    const slides = Array.from(rail.querySelectorAll<HTMLElement>('[data-product-slide]'));
    const railLeft = rail.getBoundingClientRect().left;
    let closest = 0;
    slides.forEach((slide, index) => {
      if (Math.abs(slide.getBoundingClientRect().left - railLeft) <
          Math.abs(slides[closest].getBoundingClientRect().left - railLeft)) closest = index;
    });
    if (slides.length) setActiveProduct(closest);
  };

  const goToProduct = (index: number) => {
    const rail = productRail.current;
    const slide = rail?.querySelectorAll<HTMLElement>('[data-product-slide]')[index];
    if (!rail || !slide) return;
    rail.scrollTo({
      left: rail.scrollLeft + slide.getBoundingClientRect().left - rail.getBoundingClientRect().left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    setActiveProduct(index);
  };

  return (
    <div className="nf-home">
      {/* Hero — text first (above image on mobile), side-by-side on desktop */}
      <section className="home-hero" aria-labelledby="home-hero-heading">
        <div className="home-hero-copy">
          {/* Decorative botanical elements */}
          <div className="home-hero-deco" aria-hidden="true">
            <svg className="home-hero-circle" viewBox="0 0 500 500" fill="none">
              <circle cx="250" cy="250" r="220" stroke="#1d472d" strokeWidth="1" opacity="0.15" />
              <circle cx="250" cy="250" r="168" stroke="#1d472d" strokeWidth="0.6" strokeDasharray="6 10" opacity="0.1" />
              <circle cx="250" cy="250" r="110" stroke="#1d472d" strokeWidth="0.4" opacity="0.08" />
            </svg>
            <svg className="home-hero-leaf" viewBox="0 0 60 90" fill="none">
              <path d="M30 90C30 90 0 60 0 30C0 13 13 0 30 0C47 0 60 13 60 30C60 60 30 90 30 90Z" fill="#1d472d" opacity="0.08" />
              <path d="M30 0 L30 90" stroke="#1d472d" strokeWidth="0.5" opacity="0.1" />
            </svg>
          </div>
          <div className="home-hero-inner">
            <div>
              <p className="home-eyebrow">New Nature Beauty Cosmetics Ltd</p>
              <h1 id="home-hero-heading" className="home-display">Make Your Hair<br /><em>Blossom.</em></h1>
            </div>
            <div className="home-hero-introduction">
              <p className="home-hero-description">
                Shampoo, conditioner, hair cream, scalp care and styling gel from Nature Field.
              </p>
              <div className="home-actions">
                <button type="button" className="home-button home-button-primary" onClick={() => navigate('/shop')}>
                  Shop products <ArrowRight size={17} aria-hidden="true" />
                </button>
                <button type="button" className="home-text-link" onClick={() => navigate('/distributors')}>
                  Become a distributor <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="home-hero-image">
          <div className="home-hero-floats" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </div>
          {HERO_IMAGES.map((image, index) => (
            <div key={image.src} className={`home-hero-frame${index === heroImage ? ' is-active' : ''}`} aria-hidden="true">
              <img
                src={image.src}
                alt=""
                data-hero-image={image.description}
                className={index === heroImage ? 'is-active' : ''}
                fetchPriority={index === 0 ? 'high' : 'low'}
                onLoad={() => setLoadedImages((current) => current.includes(index) ? current : [...current, index])}
                onError={() => setFailedImages((current) => current.includes(index) ? current : [...current, index])}
              />
            </div>
          ))}
          {loadedImages.length > 1 && (
            <div className="home-hero-controls" role="group" aria-label="Hero image controls">
              {HERO_IMAGES.map((image, index) => (
                <button
                  key={image.src}
                  type="button"
                  className="home-hero-dot"
                  aria-label={`Show image ${index + 1} of ${HERO_IMAGES.length}: ${image.description}`}
                  aria-current={index === heroImage}
                  disabled={!loadedImages.includes(index)}
                  onClick={() => setHeroImage(index)}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
        <a className="home-hero-scroll" href="#home-collection">
          Explore the collection <ChevronDown size={16} aria-hidden="true" />
        </a>
      </section>

      {/* Categories — first commerce section after hero */}
      <section id="home-collection" tabIndex={-1} className="home-section home-categories" aria-labelledby="category-heading">
        <div className="home-wrap">
          <div className="home-section-heading" data-home-reveal>
            <div>
              <p className="home-eyebrow">Shop by category</p>
              <h2 id="category-heading" className="home-heading">Find your kind of care.</h2>
            </div>
            <p>From the first cleanse to the finishing touch, discover care for every part of your routine.</p>
          </div>
          <div className="home-category-rail" aria-label="Product categories">
            {categoryData.map((cat) => (
              <button
                type="button"
                key={cat.name}
                className="home-category"
                onClick={() => navigate(`/shop/category/${encodeURIComponent(cat.route)}`)}
              >
                <span className="home-category-image">
                  <img src={cat.image} alt="" loading="lazy" />
                  <span className="home-category-arrow"><ArrowRight size={18} aria-hidden="true" /></span>
                </span>
                <span className="home-category-title">{cat.name}</span>
                <span className="home-category-description">
                  {cat.count > 0
                    ? `${cat.count} product${cat.count !== 1 ? 's' : ''}${cat.startingPrice ? ` from ${formatNgn(cat.startingPrice)}` : ''}`
                    : cat.description}
                </span>
                <span className="home-category-shop-now">Shop now →</span>
              </button>
            ))}
          </div>
          <p className="home-swipe-hint">Swipe to explore <ArrowRight size={14} aria-hidden="true" /></p>
        </div>
      </section>

      {/* Featured products — immediately after categories */}
      <section className="home-featured" aria-labelledby="featured-heading">
        <div className="home-wrap">
          <div className="home-section-heading" data-home-reveal>
            <div>
              <p className="home-eyebrow">From across the range</p>
              <h2 id="featured-heading" className="home-heading">Explore our <em>products.</em></h2>
            </div>
            <button type="button" className="home-text-link" onClick={() => navigate('/shop')}>
              View the full collection <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          {featuredProducts.length > 0 ? (
            <>
              <div className="home-product-rail" ref={productRail} onScroll={updateActiveProduct} aria-label="Featured products">
                {featuredProducts.map((product) => {
                  const variant = product.variants.length ? getDefaultVariant(product) : undefined;
                  return (
                    <article className="home-product" key={product.id} data-product-slide>
                      <button type="button" className="home-product-image" onClick={() => navigate(`/product/${product.slug}`)} aria-label={`View ${product.name}`}>
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg';
                          }}
                        />
                      </button>
                      <p className="home-product-meta">{product.category}</p>
                      <button type="button" className="home-product-name" onClick={() => navigate(`/product/${product.slug}`)}>{product.name}</button>
                      <p className="home-product-description">{product.shortSummary}</p>
                      <div className="home-product-bottom">
                        {variant && (
                          <span>
                            From {formatNgn(getStartingPriceNgn(product))}
                            {product.variants.length > 1 && <small className="home-product-variant">Adds {variant.label}</small>}
                          </span>
                        )}
                        {variant && isProductAvailable(product) && orderingEnabled ? (
                          <button type="button" className="home-product-add" onClick={() => void handleAddToCart(product.id, variant.id, product.slug)} aria-label={`Add ${product.name} to cart`}>
                            Add <span aria-hidden="true">+</span>
                          </button>
                        ) : (
                          <button type="button" className="home-product-add" onClick={() => navigate(`/product/${product.slug}`)}>
                            Details <ArrowRight size={16} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="home-carousel-controls">
                <span aria-live="polite">{String(activeProduct + 1).padStart(2, '0')} / {String(featuredProducts.length).padStart(2, '0')}</span>
                <div className="home-carousel-progress" aria-hidden="true">
                  {featuredProducts.map((product, index) => <span key={product.id} className={index === activeProduct ? 'is-active' : ''} />)}
                </div>
                <button type="button" aria-label="Previous featured product" disabled={activeProduct === 0} onClick={() => goToProduct(activeProduct - 1)}><ArrowLeft size={18} /></button>
                <button type="button" aria-label="Next featured product" disabled={activeProduct >= featuredProducts.length - 1} onClick={() => goToProduct(activeProduct + 1)}><ArrowRight size={18} /></button>
              </div>
            </>
          ) : <p>Our collection is currently unavailable. Please check back later.</p>}
          <p className="home-catalogue-note">Product information, prices and availability are illustrative.</p>
        </div>
      </section>

      {/* Wash Day — shampoo + conditioner */}
      {washDayProducts.length > 0 && (
        <section className="home-section home-washday" aria-labelledby="washday-heading">
          <div className="home-wrap">
            <div className="home-washday-grid">
              <div className="home-washday-image home-reveal-image" data-home-reveal>
                <img src="/assets/revamp/natural-curls-portrait.jpg" alt="Black woman with natural curls on wash day" loading="lazy" />
              </div>
              <div>
                <div data-home-reveal>
                  <p className="home-eyebrow">Wash Day</p>
                  <h2 id="washday-heading" className="home-heading">Cleanse, then <em>condition.</em></h2>
                  <p className="home-washday-desc">Shampoo and conditioner from the Nature Field range, side by side.</p>
                  <div className="home-actions">
                    <button type="button" className="home-text-link" onClick={() => navigate('/shop/category/Hair%20Shampoo')}>
                      Shop shampoo <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="home-text-link" onClick={() => navigate('/shop/category/Hair%20Conditioner')}>
                      Shop conditioner <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="home-sm-products">
                  {washDayProducts.map((product, i) => {
                    const variant = product.variants.length ? getDefaultVariant(product) : undefined;
                    return (
                      <article key={product.id} className="home-sm-card" data-home-reveal style={{ '--reveal-delay': `${i * 0.1}s` } as React.CSSProperties}>
                        <button type="button" className="home-sm-card-image" onClick={() => navigate(`/product/${product.slug}`)} aria-label={`View ${product.name}`}>
                          <img src={product.image} alt={product.name} loading="lazy"
                            onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg'; }} />
                        </button>
                        <p className="home-product-meta">{product.category}</p>
                        <button type="button" className="home-product-name" onClick={() => navigate(`/product/${product.slug}`)}>{product.name}</button>
                        <div className="home-product-bottom">
                          <span>From {formatNgn(getStartingPriceNgn(product))}</span>
                          {variant && isProductAvailable(product) && orderingEnabled ? (
                            <button type="button" className="home-product-add" onClick={() => void handleAddToCart(product.id, variant.id, product.slug)} aria-label={`Add ${product.name} to cart`}>Add <span aria-hidden="true">+</span></button>
                          ) : (
                            <button type="button" className="home-product-add" onClick={() => navigate(`/product/${product.slug}`)}>Details <ArrowRight size={15} aria-hidden="true" /></button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Scalp Care and Hair Cream — between wash days */}
      {scalpCareProducts.length > 0 && (
        <section className="home-section home-scalp" aria-labelledby="scalp-heading">
          <div className="home-wrap">
            <div className="home-scalp-grid">
              <div data-home-reveal>
                <p className="home-eyebrow">Scalp Care and Hair Cream</p>
                <h2 id="scalp-heading" className="home-heading">Between <em>wash days.</em></h2>
                <p className="home-scalp-desc">Sulphur Plus, Scalp Spray, Miracle Oil and Herbal Hair Cream from the Nature Field range.</p>
                <button type="button" className="home-text-link" style={{ marginTop: '24px' }} onClick={() => navigate('/shop/category/Hair%20Cream')}>
                  Shop hair cream <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="home-sm-products home-scalp-products">
                {scalpCareProducts.map((product, i) => {
                  const variant = product.variants.length ? getDefaultVariant(product) : undefined;
                  return (
                    <article key={product.id} className="home-sm-card" data-home-reveal style={{ '--reveal-delay': `${i * 0.08}s` } as React.CSSProperties}>
                      <button type="button" className="home-sm-card-image" onClick={() => navigate(`/product/${product.slug}`)} aria-label={`View ${product.name}`}>
                        <img src={product.image} alt={product.name} loading="lazy"
                          onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg'; }} />
                      </button>
                      <p className="home-product-meta">{product.category}</p>
                      <button type="button" className="home-product-name" onClick={() => navigate(`/product/${product.slug}`)}>{product.name}</button>
                      <div className="home-product-bottom">
                        <span>From {formatNgn(getStartingPriceNgn(product))}</span>
                        {variant && isProductAvailable(product) && orderingEnabled ? (
                          <button type="button" className="home-product-add" onClick={() => void handleAddToCart(product.id, variant.id, product.slug)} aria-label={`Add ${product.name} to cart`}>Add <span aria-hidden="true">+</span></button>
                        ) : (
                          <button type="button" className="home-product-add" onClick={() => navigate(`/product/${product.slug}`)}>Details <ArrowRight size={15} aria-hidden="true" /></button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Styling Gel feature */}
      {stylingGelProduct && stylingGelProduct.variants.length > 0 && (
        <section className="home-section home-gel" aria-labelledby="gel-heading">
          <div className="home-wrap">
            <div className="home-gel-grid">
              <div className="home-gel-image home-reveal-image" data-home-reveal>
                <img src={stylingGelProduct.image} alt={stylingGelProduct.name} loading="lazy"
                  onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg'; }} />
              </div>
              <div data-home-reveal>
                <p className="home-eyebrow">Styling</p>
                <h2 id="gel-heading" className="home-heading">{stylingGelProduct.name}</h2>
                <p className="home-gel-desc">{stylingGelProduct.shortSummary || 'Styling gel in a 200g jar.'}</p>
                <div className="home-gel-variants">
                  {stylingGelProduct.variants.map(variant => (
                    <div key={variant.id} className="home-gel-variant">
                      <div>
                        <p className="home-gel-variant-label">{variant.sizeText || variant.label}</p>
                        <p className="home-gel-variant-price">{formatNgn(variant.illustrativePriceNgn || getStartingPriceNgn(stylingGelProduct))}</p>
                      </div>
                      {isProductAvailable(stylingGelProduct) && orderingEnabled ? (
                        <button type="button" className="home-button home-button-primary home-gel-add"
                          onClick={() => void handleAddToCart(stylingGelProduct.id, variant.id, stylingGelProduct.slug)}>
                          Add to bag
                        </button>
                      ) : (
                        <button type="button" className="home-button home-gel-add" style={{ border: '1px solid #aab5a8' }}
                          onClick={() => navigate(`/product/${stylingGelProduct.slug}`)}>
                          View details
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" className="home-text-link" style={{ marginTop: '20px' }}
                  onClick={() => navigate(`/product/${stylingGelProduct.slug}`)}>
                  View product details <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Editorial story — care that understands */}
      <section className="home-section home-intro">
        <div className="home-wrap home-editorial-grid">
          <div className="home-editorial-image home-reveal-image" data-home-reveal>
            <img src="/assets/revamp/natural-curls-botanical.jpg" alt="Woman with natural curls beside greenery" loading="lazy" />
            <span>THE NATURE FIELD WAY</span>
          </div>
          <div className="home-editorial-copy" data-home-reveal>
            <p className="home-eyebrow">Care that understands</p>
            <h2 className="home-heading">Your hair deserves care that lets it be <em>itself.</em></h2>
            <p>Nature Field focuses on clear routines and thoughtful formulations for textured, natural and treated hair.</p>
            <p>Made for the little rituals that make a difference to your day.</p>
            <button type="button" className="home-text-link" onClick={() => navigate('/about')}>
              Discover our story <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="home-philosophy">
        <div className="home-wrap home-philosophy-inner" data-home-reveal>
          <p className="home-eyebrow">A more considered routine</p>
          <h2>Care for your hair.<br /><em>Make space for you.</em></h2>
          <div className="home-philosophy-list">
            <div><p>Choose care for your hair and your routine.</p></div>
            <div><p>Explore options for natural, relaxed and treated hair.</p></div>
            <div><p>Find guidance and support along the way.</p></div>
          </div>
        </div>
      </section>

      <section className="home-section home-botanical">
        <div className="home-wrap home-botanical-grid">
          <div className="home-botanical-copy" data-home-reveal>
            <p className="home-eyebrow">Rooted in botanicals</p>
            <h2 className="home-heading">Thoughtful formulas.<br /><em>Everyday rituals.</em></h2>
            <p>Explore the ingredients and product guidance behind the collection. Complete ingredient lists are subject to confirmation.</p>
            <button type="button" className="home-text-link" onClick={() => navigate('/learn')}>
              Explore the journal <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="home-botanical-image home-reveal-image" data-home-reveal>
            <img src="/assets/catalog/miracle-oil-gallery.jpg" alt="Nature Field Miracle Oil product photograph" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="home-section home-routine">
        <div className="home-wrap">
          <div className="home-section-heading" data-home-reveal>
            <div><p className="home-eyebrow">A little guidance</p><h2 className="home-heading">Make room for <em>your routine.</em></h2></div>
            <p>Start where you are. Choose what feels right for your hair and follow each product's guidance.</p>
          </div>
          <div className="home-routine-steps">
            {[
              ['Explore', 'Browse the collection for your hair and your needs.', '/shop'],
              ['Choose', 'Find the products and sizes that suit your routine.', '/shop'],
              ['Learn', 'Discover practical guidance for your haircare journey.', '/learn'],
            ].map(([title, text, route]) => (
              <button type="button" key={title} onClick={() => navigate(route)}>
                <strong>{title}</strong><p>{text}</p><ArrowRight size={19} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="home-story">
        <div className="home-story-image"><img src="/assets/revamp/portrait-afro.jpg" alt="Black woman with natural textured hair" loading="lazy" /></div>
        <div className="home-story-copy" data-home-reveal>
          <p className="home-eyebrow">From Nigeria, with care</p>
          <h2 className="home-heading">Made for the beauty of <em>your hair.</em></h2>
          <p>Nature Field is operated by New Nature Beauty Cosmetics Ltd, serving natural and treated hair needs in Nigeria and West Africa.</p>
          <button type="button" className="home-text-link home-text-link-light" onClick={() => navigate('/about')}>Read our story <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </section>

      <section className="home-section home-support">
        <div className="home-wrap home-support-grid">
          <div data-home-reveal>
            <p className="home-eyebrow">Here when you need us</p>
            <h2 className="home-heading">Good care starts with <em>good questions.</em></h2>
            <p>Find clear product guidance and support for your haircare journey.</p>
            <button type="button" className="home-text-link" onClick={() => navigate('/contact')}>Talk to us <ArrowRight size={17} aria-hidden="true" /></button>
          </div>
          <div className="home-faq">
            {FAQS.map((faq, index) => (
              <div key={faq.question}>
                <button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} aria-expanded={openFaq === index}>
                  {faq.question}<ChevronDown size={18} className={openFaq === index ? 'is-open' : ''} aria-hidden="true" />
                </button>
                {openFaq === index && <p>{faq.answer}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Distributor programme */}
      <section className="home-distributor" aria-labelledby="distributor-heading">
        <div className="home-wrap">
          <div className="home-distributor-grid">
            <div className="home-distributor-image home-reveal-image" data-home-reveal>
              <img src="/assets/revamp/nf-source-team.jpg" alt="Three Black women with natural afro hair embracing, showcasing the Nature Field community" loading="lazy" />
            </div>
            <div data-home-reveal>
              <p className="home-eyebrow">Partner Network</p>
              <h2 id="distributor-heading" className="home-heading">Join the Nature Field <em>distributor programme.</em></h2>
              <p className="home-distributor-desc">Salon owners, beauty stores and regional partners can apply, complete a private identity check and follow their review in one workspace.</p>
              <ul className="home-distributor-features">
                <li>Apply online</li>
                <li>Private identity check</li>
                <li>Follow your application</li>
              </ul>
              <div className="home-distributor-actions">
                <button type="button" className="home-button home-button-light" onClick={() => navigate('/distributors')}>
                  Become a distributor <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button type="button" className="home-text-link home-text-link-light" onClick={() => navigate('/distributor/auth')}>
                  Account <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-community">
        <div className="home-wrap" data-home-reveal>
          <p className="home-eyebrow">Stay close to the journey</p>
          <h2 className="home-heading">Join the Nature Field <em>family.</em></h2>
          <p>Newsletter sign-up is not connected yet. Your email will not be saved or sent.</p>
          {!orderingEnabled ? (
            <p className="home-newsletter-status" role="status">Newsletter sign-up is unavailable. No email address will be collected or sent.</p>
          ) : leadSubmitted ? (
            <p className="home-newsletter-status" role="status">Sign-up is unavailable. Your email was not saved or sent.</p>
          ) : (
            <form className="home-newsletter" onSubmit={(event) => { event.preventDefault(); setLeadEmail(''); setLeadSubmitted(true); }}>
              <label className="sr-only" htmlFor="nature-field-lead-email">Email address</label>
              <input id="nature-field-lead-email" type="email" required value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} placeholder="Email address" />
              <button type="submit" className="home-button home-button-light">Join the community <ArrowRight size={17} aria-hidden="true" /></button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
