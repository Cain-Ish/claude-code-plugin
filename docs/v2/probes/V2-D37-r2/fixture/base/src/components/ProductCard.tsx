import { formatPrice } from '../lib/money';
import { productImageUrl } from '../lib/urls';
import type { Product } from '../types';
import { Button } from './Button';

export function ProductCard({ product, onAdd }: { product: Product; onAdd: (p: Product) => void }) {
  return (
    <article className="card">
      <img src={productImageUrl(product.id, 320)} alt={product.title} />
      <h3>{product.title}</h3>
      <p>{formatPrice(product.priceCents)}</p>
      <Button onClick={() => onAdd(product)}>ADD TO CART</Button>
    </article>
  );
}
