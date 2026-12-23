export interface Customer {
  id: string;
  name: string;
  email: string;
  street: string;
  city: string;
  tier: 'standard' | 'gold';
  avatarFile: string | null;
  lastSeenAt: string;
  deletedAt: string | null;
}

export interface Product {
  id: string;
  title: string;
  priceCents: number;
  stock: number;
}

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  customerId: string;
  lines: CartLine[];
  totalCents: number;
  placedAt: string;
}
