import type { Product } from "@/db/schema";
import { retailer } from "@/lib/media";
import { ProductIcon } from "@/components/site/Icons";

/** Shop cards. Buy links go through /go/<id> so clicks are counted, then on to Amazon, Walmart, etc. */
export function GiftGrid({ products }: { products: Product[] }) {
  return (
    <div className="shop">
      {products.map((p) => {
        const shopName = retailer(p.url);
        return (
          <article className="gift" key={p.id}>
            {p.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.imageUrl} alt="" loading="lazy" />
            ) : (
              <div className="gift-ph" aria-hidden="true"><ProductIcon kind={p.kind === "Free guide" ? "book" : "gift"} /></div>
            )}
            <div className="gift-body">
              <h3>{p.name}</h3>
              {p.description && <p>{p.description}</p>}
              <div className="gift-foot">
                {p.price && <span className="price">{p.price}</span>}
                {p.url && (
                  <a className="btn sm" href={`/go/${p.id}`} target="_blank" rel="sponsored noopener">
                    {p.kind === "Free guide" ? "Get it free" : shopName ? `Buy on ${shopName}` : "Shop now"}
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
