import { Star } from 'lucide-react';

export function ProductCard({ product, usd, inr, onGetStarted }) {
  // usd and inr may be undefined while loading

  return (
    <div className="bg-[var(--site-surface)] rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      {/* Image */}
      <div className="h-48 bg-[var(--site-surface)] overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--site-brand-secondary)] to-[var(--site-brand-accent)]">
            <span className="text-[var(--site-text-muted)]">No image</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-lg text-[var(--site-text)] mb-2">
          {product.name}
        </h3>

        {product.description && (
          <p className="text-sm text-[var(--site-text)] mb-3 line-clamp-2">
            {product.description}
          </p>
        )}

        {/* Rating */}
        {product.rating && (
          <div className="flex items-center gap-1 mb-3">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < product.rating
                      ? 'text-[var(--site-brand-accent-text)] fill-[var(--site-brand-accent)]'
                      : 'text-[var(--site-text-muted)]'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-[var(--site-text)]">
              ({product.reviewCount || 0})
            </span>
          </div>
        )}

        {/* Price display */}
        <div className="mb-4">
          <span className="text-lg font-bold text-[var(--site-brand-secondary-text)]">
            {usd != null ? `$${usd}` : '...'}
          </span>
          <span className="ml-2 text-sm text-[var(--site-text)]">
            {inr != null ? `₹${inr}` : ''}
          </span>
        </div>
        <div className="flex justify-end">
          <button
            onClick={onGetStarted}
            className="bg-[var(--site-brand-secondary)] text-[var(--site-on-secondary)] px-4 py-2 rounded-lg hover:bg-[var(--site-brand-secondary)]"
          >
            Get started
          </button>
        </div>
      </div>
    </div>
  );
}
