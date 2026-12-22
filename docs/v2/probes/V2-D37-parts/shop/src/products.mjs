export const products = [
  { sku: 'TEA-01', name: 'Green tea', grams: 100, stock: 40 },
  { sku: 'TEA-02', name: 'Black tea', grams: 100, stock: 0 },
  { sku: 'COF-01', name: 'House coffee', grams: 250, stock: 12 },
];

export function inStock(product) {
  return product.stock > 0;
}
