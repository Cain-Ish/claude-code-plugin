import { CDN, SITE } from '../config';

export const pageUrl = (path: string) => `${SITE}/${path}`;

export const productImageUrl = (id: string, width: number) => `${CDN}/products/${id}-${width}.webp`;

export const personImageUrl = (file: string) => `/static/avatars/${file}`;
