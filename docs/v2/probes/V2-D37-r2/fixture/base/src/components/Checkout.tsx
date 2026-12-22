import { cartTotal } from '../cart';
import { formatPrice } from '../lib/money';
import type { CartLine } from '../types';
import { Button } from './Button';

export function Checkout({ lines, onPay }: { lines: CartLine[]; onPay: () => void }) {
  return (
    <section className="checkout">
      <ul>
        {lines.map((l) => (
          <li key={l.product.id}>{l.quantity} × {l.product.title}</li>
        ))}
      </ul>
      <p>Total: {formatPrice(cartTotal(lines))}</p>
      <Button onClick={onPay}>Pay now</Button>
    </section>
  );
}
