/**
 * Bundle prices shown on the Buy data page as a preview.
 * The shops themselves are the source of truth: update these when their
 * prices change. Prices in GH₵.
 */
export type Network = 'MTN' | 'Telecel' | 'AirtelTigo'
export type Bundle = { size: string; price: number }

/** Date the prices below were copied from the shops. */
export const PRICES_CHECKED = '19 Dec 2026'

/** Fast lane (Cyrus DataHub), copied 19 Dec 2026. */
export const FAST_PRICES: Record<Network, Bundle[]> = {
  MTN: [
    { size: '1GB', price: 4.5 },
    { size: '2GB', price: 9 },
    { size: '3GB', price: 13.68 },
    { size: '4GB', price: 18.24 },
    { size: '5GB', price: 23 },
    { size: '6GB', price: 27.25 },
    { size: '8GB', price: 36.34 },
    { size: '10GB', price: 44.4 },
    { size: '15GB', price: 66.36 },
    { size: '20GB', price: 86.9 },
    { size: '25GB', price: 105.6 },
    { size: '30GB', price: 129.8 },
    { size: '40GB', price: 173.8 },
    { size: '50GB', price: 216.7 },
  ],
  Telecel: [
    { size: '10GB', price: 42.35 },
    { size: '15GB', price: 63.53 },
    { size: '20GB', price: 84.7 },
    { size: '30GB', price: 127.05 },
    { size: '35GB', price: 148.23 },
    { size: '40GB', price: 169.4 },
    { size: '45GB', price: 190.58 },
    { size: '50GB', price: 211.75 },
    { size: '100GB', price: 423.5 },
  ],
  AirtelTigo: [
    { size: '1GB', price: 4.31 },
    { size: '2GB', price: 8.69 },
    { size: '4GB', price: 16.89 },
    { size: '5GB', price: 21.01 },
    { size: '6GB', price: 25.36 },
    { size: '10GB', price: 42.35 },
  ],
}

/**
 * Slow lane (NeedHub). Empty until its prices are added; the page then shows
 * them next to the fast lane's.
 */
export const SLOW_PRICES: Partial<Record<Network, Bundle[]>> = {}

export const NETWORKS: Network[] = ['MTN', 'Telecel', 'AirtelTigo']
