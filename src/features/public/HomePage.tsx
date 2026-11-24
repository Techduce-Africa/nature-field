import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { ProductCard } from '../../components/ProductCard';
import { Button } from '../../components/ui';

export function HomePage() {
  const { navigate } = useRouter();
  const { products, articles, addToCart } = useAppState();

  const publishedProducts = products.filter((p) => p.published);
  const featuredProducts = publishedProducts.filter((p) => p.featured).slice(0, 4);

  const categoryTiles = [
    {
      name: 'Hair Shampoo',
      description: 'Gentle herbal cleansing formulas prepared for natural hair and protective styles.',
      image: '/assets/media/washday-routine.jpg',
      to: `/shop/category/${encodeURIComponent('Hair Shampoo')}`,
    },
    {
      name: 'Hair Conditioner',
      description: 'Leave-in sprays, slip conditioners, and intensive weekly treatment masks.',
      image: '/assets/media/raw-shea-bowl.jpg',
      to: `/shop/category/${encodeURIComponent('Hair Conditioner')}`,
    },
    {
      name: 'Hair Cream & Oils',
      description: 'Daily nourishing creams, pomades, and botanical sealing oils.',
      image: '/assets/media/botanical-hibiscus-coconut.jpg',
      to: `/shop/category/${encodeURIComponent('Hair Cream')}`,
    },
  ];

  return (
    <div>
      {/* Editorial Hero — Chinaza Figma Option A Direction */}
      <section className="bg-[#F5F1E5] border-b border-[#E4E5DC]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F734B]">
              New Nature Beauty Cosmetics Ltd · Proposed UI
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold text-[#1D472D] leading-[1.08]">
              Make your hair <em className="italic font-normal text-[#285B3B]">blossom</em>.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#3F463D]">
              Botanical haircare essentials crafted for natural curls, coils, braids, and protective
              styles. Explore our care collection or apply to partner as a regional distributor.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/shop')}>
                <span>Shop Products</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/distributors')}>
                Explore Distributor Programme
              </Button>
            </div>
            <p className="text-xs text-[#5A6258]">
              Note: Product imagery, sample prices (₦), and ingredient summaries shown in this prototype
              await final client verification.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#DCE0CE] bg-white shadow-sm">
              <img
                src="/assets/media/hero-portrait.jpg"
                alt="Nigerian woman with healthy natural curls representing Nature Field editorial direction"
                className="aspect-[4/3] w-full object-cover object-top"
              />
              <div className="border-t border-[#E4E5DC] bg-[#FFFEFA] px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#1D472D]">
                    Nature Field Care Range (Illustrative Concept)
                  </p>
                  <p className="text-[11px] text-[#5A6258]">
                    Shampoos · Conditioners · Creams · Botanical Oils
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="text-xs font-semibold text-[#285B3B] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Browse Range →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
              Collections
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D]">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-medium text-[#285B3B] hover:underline text-left cursor-pointer"
          >
            View complete catalogue →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {categoryTiles.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => navigate(cat.to)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E5DC] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#A4B07C] cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F1E5]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-editorial text-xl font-semibold text-[#1D472D]">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5A6258]">{cat.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#285B3B]">
                  Explore {cat.name} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products Grid */}
      <section className="border-y border-[#E4E5DC] bg-[#F7F7F3]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
                Featured Care Essentials
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D]">
                Everyday Botanical Routines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-medium text-[#285B3B] hover:underline text-left cursor-pointer"
            >
              Shop all {publishedProducts.length} items →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={(slug) => navigate(`/product/${slug}`)}
                onAddToCart={(pid, vid) => addToCart(pid, vid, 1)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Brand Trust Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
            Our Standard
          </p>
          <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D]">
            Why Customers Choose Nature Field
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Leaf,
              title: 'Botanical Formulation Care',
              body: 'Crafted around familiar plant ingredients such as aloe, shea butter, and botanical oils. Final INCI statements await client verification.',
            },
            {
              icon: Sparkles,
              title: 'Designed for Textured Hair',
              body: 'Practical wash-day cleansers, slip conditioners, and moisture-sealing creams tailored for coils, curls, braids, and protective styles.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparent Ordering & Support',
              body: 'Verified retail order tracking, clear regional delivery zones, and direct customer support through New Nature Beauty Cosmetics Ltd.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[#E4E5DC] bg-white p-6"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F1E5] text-[#285B3B]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-editorial text-lg font-semibold text-[#1D472D]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A6258]">{pillar.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Distributor Opportunity Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-[#1D472D] text-[#FFFEFA]">
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="p-8 sm:p-10 lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A4B07C]">
                Partner Network (Scope B)
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">
                Join the Nature Field Distributor Programme
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#DDE5D5]">
                Salon owners, beauty stores, and verified regional partners can submit an
                onboarding application, track KYC review, manage partner orders, and view
                auditable referral attribution.
              </p>
              <ul className="space-y-1.5 text-xs text-[#EDF2EA]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#A4B07C] shrink-0" />
                  <span>Structured application reference &amp; KYC verification workflow</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#A4B07C] shrink-0" />
                  <span>Clear separation of Estimated, Pending, Approved, and Reversed cashback states</span>
                </li>
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  className="bg-[#C34740] hover:bg-[#A32A24] text-white"
                  onClick={() => navigate('/distributors/apply')}
                >
                  Apply as a Distributor
                </Button>
                <Button
                  variant="outline"
                  className="bg-transparent text-white border-[#4F7D5E] hover:bg-[#285B3B]"
                  onClick={() => navigate('/distributors/how-it-works')}
                >
                  How It Works
                </Button>
              </div>
            </div>
            <div className="lg:col-span-5 h-full">
              <img
                src="/assets/media/fulfilment-box.jpg"
                alt="Nature Field distributor dispatch carton concept"
                className="h-64 w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Blog / Learning Preview */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
              Education &amp; Guides
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D]">
              Healthy Hair Journey &amp; Tips
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/learn')}
            className="text-sm font-medium text-[#285B3B] hover:underline text-left cursor-pointer"
          >
            Read all guides →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {articles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => navigate(`/learn/${article.slug}`)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E5DC] bg-white text-left transition-all hover:border-[#A4B07C] cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F1E5]">
                <img
                  src={article.coverImage}
                  alt={article.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
                    {article.category} · {article.readTime}
                  </p>
                  <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#1D472D] group-hover:text-[#285B3B]">
                    {article.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5A6258] line-clamp-2">
                    {article.excerpt}
                  </p>
                </div>
                <span className="mt-4 text-xs font-semibold text-[#285B3B]">Read Article →</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
