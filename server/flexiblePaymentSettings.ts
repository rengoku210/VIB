// Flexible Payment Plans Configuration & Calculation Engine
// Independent engines for VP Services and Lifetime Guaranteed Accounts
import crypto from 'node:crypto';
import { db } from './db.js';

export interface VpPaymentPlanOption {
  id: string;
  name: string;
  frequency: 'weekly' | 'monthly' | '15days';
  duration: number; // in weeks or months
  installmentAmount: number;
  downPayment: number;
  balance: number;
  totalPayable: number;
  description?: string;
}

export interface VpPackageFlexibleConfig {
  id: string;
  vpAmount: number;
  name: string;
  priceINR: number;
  downPaymentPct: number;
  downPaymentINR: number;
  badge?: string;
  payAfter15DaysPrice?: number;
  plans: VpPaymentPlanOption[];
}

export interface VpFlexibleSettings {
  category: 'vp';
  in: {
    enabled: boolean;
    packages: VpPackageFlexibleConfig[];
  };
  php: {
    enabled: boolean;
    packages: VpPackageFlexibleConfig[];
  };
  weeklyLateFee: number;
  monthlyLateFee: number;
}

export interface AccountPlanOption {
  id?: string;
  name: string;
  frequency: 'weekly' | 'monthly';
  installments: number;
  downPaymentPct?: number;
  fixedProfit?: number;
}

export interface AccountSlabConfig {
  id: string;
  name: string;
  minPrice: number;
  maxPrice: number;
  downPaymentPct?: number;
  fixedProfit?: number;
  options: AccountPlanOption[];
}

export interface AccountFlexibleSettings {
  category: 'account';
  enabled: boolean;
  minAmount: number;
  slabs: AccountSlabConfig[];
  weeklyLateFee: number;
  monthlyLateFee: number;
}

export const DEFAULT_VP_SETTINGS: VpFlexibleSettings = {
  category: 'vp',
  in: {
    enabled: true,
    packages: [
      {
        id: 'vp-in-1000',
        vpAmount: 1000,
        name: '1,000 Valorant Points',
        priceINR: 1190,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 1190,
        plans: [
          {
            id: 'in-1k-w4',
            name: '₹398 × 4 Weeks',
            frequency: 'weekly',
            duration: 4,
            installmentAmount: 398,
            downPayment: 0,
            balance: 1592,
            totalPayable: 1592,
            description: 'Pay ₹398 every week for 4 weeks.'
          },
          {
            id: 'in-1k-m4',
            name: '₹597 × 4 Months',
            frequency: 'monthly',
            duration: 4,
            installmentAmount: 597,
            downPayment: 0,
            balance: 2388,
            totalPayable: 2388,
            description: 'Pay ₹597 every month for 4 months.'
          }
        ]
      },
      {
        id: 'vp-in-2050',
        vpAmount: 2050,
        name: '2,050 Valorant Points',
        priceINR: 2150,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 2150,
        plans: [
          {
            id: 'in-2k-w10',
            name: '₹395 × 10 Weeks',
            frequency: 'weekly',
            duration: 10,
            installmentAmount: 395,
            downPayment: 0,
            balance: 3950,
            totalPayable: 3950,
            description: 'Pay ₹395 every week for 10 weeks.'
          },
          {
            id: 'in-2k-m6',
            name: '₹808 × 6 Months',
            frequency: 'monthly',
            duration: 6,
            installmentAmount: 808,
            downPayment: 0,
            balance: 4848,
            totalPayable: 4848,
            description: 'Pay ₹808 every month for 6 months.'
          },
          {
            id: 'in-2k-m12',
            name: '₹571 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 571,
            downPayment: 0,
            balance: 6852,
            totalPayable: 6852,
            description: 'Pay ₹571 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-in-5350',
        vpAmount: 5350,
        name: '5,350 Valorant Points',
        priceINR: 4899,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 4899,
        plans: [
          {
            id: 'in-5k-w10',
            name: '₹760 × 10 Weeks',
            frequency: 'weekly',
            duration: 10,
            installmentAmount: 760,
            downPayment: 0,
            balance: 7600,
            totalPayable: 7600,
            description: 'Pay ₹760 every week for 10 weeks.'
          },
          {
            id: 'in-5k-w16',
            name: '₹506 × 16 Weeks',
            frequency: 'weekly',
            duration: 16,
            installmentAmount: 506,
            downPayment: 0,
            balance: 8096,
            totalPayable: 8096,
            description: 'Pay ₹506 every week for 16 weeks.'
          },
          {
            id: 'in-5k-m6',
            name: '₹1,516 × 6 Months',
            frequency: 'monthly',
            duration: 6,
            installmentAmount: 1516,
            downPayment: 0,
            balance: 9096,
            totalPayable: 9096,
            description: 'Pay ₹1,516 every month for 6 months.'
          },
          {
            id: 'in-5k-m12',
            name: '₹966 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 966,
            downPayment: 0,
            balance: 11592,
            totalPayable: 11592,
            description: 'Pay ₹966 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-in-11000',
        vpAmount: 11000,
        name: '11,000 Valorant Points',
        priceINR: 9450,
        downPaymentPct: 0,
        downPaymentINR: 0,
        badge: 'MOST POPULAR',
        payAfter15DaysPrice: 9450,
        plans: [
          {
            id: 'in-11k-w10',
            name: '₹1,295 × 10 Weeks',
            frequency: 'weekly',
            duration: 10,
            installmentAmount: 1295,
            downPayment: 0,
            balance: 12950,
            totalPayable: 12950,
            description: 'Pay ₹1,295 every week for 10 weeks.'
          },
          {
            id: 'in-11k-w20',
            name: '₹747 × 20 Weeks',
            frequency: 'weekly',
            duration: 20,
            installmentAmount: 747,
            downPayment: 0,
            balance: 14940,
            totalPayable: 14940,
            description: 'Pay ₹747 every week for 20 weeks.'
          },
          {
            id: 'in-11k-m12',
            name: '₹1,412 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 1412,
            downPayment: 0,
            balance: 16944,
            totalPayable: 16944,
            description: 'Pay ₹1,412 every month for 12 months.'
          },
          {
            id: 'in-11k-m24',
            name: '₹957 × 24 Months',
            frequency: 'monthly',
            duration: 24,
            installmentAmount: 957,
            downPayment: 0,
            balance: 22968,
            totalPayable: 22968,
            description: 'Pay ₹957 every month for 24 months.'
          }
        ]
      }
    ]
  },
  php: {
    enabled: true,
    packages: [
      {
        id: 'vp-php-1475',
        vpAmount: 1475,
        name: '1,475 Valorant Points',
        priceINR: 1399,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 1399,
        plans: [
          {
            id: 'php-1475-w8',
            name: '₹199 × 8 Weeks',
            frequency: 'weekly',
            duration: 8,
            installmentAmount: 199,
            downPayment: 0,
            balance: 1592,
            totalPayable: 1592,
            description: 'Pay ₹199 every week for 8 weeks.'
          },
          {
            id: 'php-1475-m4',
            name: '₹499 × 4 Months',
            frequency: 'monthly',
            duration: 4,
            installmentAmount: 499,
            downPayment: 0,
            balance: 1996,
            totalPayable: 1996,
            description: 'Pay ₹499 every month for 4 months.'
          }
        ]
      },
      {
        id: 'vp-php-2050',
        vpAmount: 2050,
        name: '2,050 Valorant Points',
        priceINR: 2099,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 2099,
        plans: [
          {
            id: 'php-2050-w5',
            name: '₹510 × 5 Weeks',
            frequency: 'weekly',
            duration: 5,
            installmentAmount: 510,
            downPayment: 0,
            balance: 2550,
            totalPayable: 2550,
            description: 'Pay ₹510 every week for 5 weeks.'
          },
          {
            id: 'php-2050-m4',
            name: '₹882 × 4 Months',
            frequency: 'monthly',
            duration: 4,
            installmentAmount: 882,
            downPayment: 0,
            balance: 3528,
            totalPayable: 3528,
            description: 'Pay ₹882 every month for 4 months.'
          },
          {
            id: 'php-2050-m8',
            name: '₹565 × 8 Months',
            frequency: 'monthly',
            duration: 8,
            installmentAmount: 565,
            downPayment: 0,
            balance: 4520,
            totalPayable: 4520,
            description: 'Pay ₹565 every month for 8 months.'
          }
        ]
      },
      {
        id: 'vp-php-3650',
        vpAmount: 3650,
        name: '3,650 Valorant Points',
        priceINR: 3350,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 3350,
        plans: [
          {
            id: 'php-3650-w9',
            name: '₹475 × 9 Weeks',
            frequency: 'weekly',
            duration: 9,
            installmentAmount: 475,
            downPayment: 0,
            balance: 4275,
            totalPayable: 4275,
            description: 'Pay ₹475 every week for 9 weeks.'
          },
          {
            id: 'php-3650-m5',
            name: '₹959 × 5 Months',
            frequency: 'monthly',
            duration: 5,
            installmentAmount: 959,
            downPayment: 0,
            balance: 4795,
            totalPayable: 4795,
            description: 'Pay ₹959 every month for 5 months.'
          },
          {
            id: 'php-3650-m12',
            name: '₹566 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 566,
            downPayment: 0,
            balance: 6792,
            totalPayable: 6792,
            description: 'Pay ₹566 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-php-5350',
        vpAmount: 5350,
        name: '5,350 Valorant Points',
        priceINR: 4420,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 4420,
        plans: [
          {
            id: 'php-5350-w8',
            name: '₹639 × 8 Weeks',
            frequency: 'weekly',
            duration: 8,
            installmentAmount: 639,
            downPayment: 0,
            balance: 5112,
            totalPayable: 5112,
            description: 'Pay ₹639 every week for 8 weeks.'
          },
          {
            id: 'php-5350-m5',
            name: '₹1,423 × 5 Months',
            frequency: 'monthly',
            duration: 5,
            installmentAmount: 1423,
            downPayment: 0,
            balance: 7115,
            totalPayable: 7115,
            description: 'Pay ₹1,423 every month for 5 months.'
          },
          {
            id: 'php-5350-m12',
            name: '₹911 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 911,
            downPayment: 0,
            balance: 10932,
            totalPayable: 10932,
            description: 'Pay ₹911 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-php-8400',
        vpAmount: 8400,
        name: '8,400 Valorant Points',
        priceINR: 7210,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 7210,
        plans: [
          {
            id: 'php-8400-w8',
            name: '₹1,125 × 8 Weeks',
            frequency: 'weekly',
            duration: 8,
            installmentAmount: 1125,
            downPayment: 0,
            balance: 9000,
            totalPayable: 9000,
            description: 'Pay ₹1,125 every week for 8 weeks.'
          },
          {
            id: 'php-8400-m6',
            name: '₹1,834 × 6 Months',
            frequency: 'monthly',
            duration: 6,
            installmentAmount: 1834,
            downPayment: 0,
            balance: 11004,
            totalPayable: 11004,
            description: 'Pay ₹1,834 every month for 6 months.'
          },
          {
            id: 'php-8400-m12',
            name: '₹1,083 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 1083,
            downPayment: 0,
            balance: 12996,
            totalPayable: 12996,
            description: 'Pay ₹1,083 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-php-11000',
        vpAmount: 11000,
        name: '11,000 Valorant Points',
        priceINR: 9440,
        downPaymentPct: 0,
        downPaymentINR: 0,
        badge: 'MOST POPULAR',
        payAfter15DaysPrice: 9440,
        plans: [
          {
            id: 'php-11000-w8',
            name: '₹1,318 × 8 Weeks',
            frequency: 'weekly',
            duration: 8,
            installmentAmount: 1318,
            downPayment: 0,
            balance: 10544,
            totalPayable: 10544,
            description: 'Pay ₹1,318 every week for 8 weeks.'
          },
          {
            id: 'php-11000-m6',
            name: '₹2,258 × 6 Months',
            frequency: 'monthly',
            duration: 6,
            installmentAmount: 2258,
            downPayment: 0,
            balance: 13548,
            totalPayable: 13548,
            description: 'Pay ₹2,258 every month for 6 months.'
          },
          {
            id: 'php-11000-m12',
            name: '₹1,629 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 1629,
            downPayment: 0,
            balance: 19548,
            totalPayable: 19548,
            description: 'Pay ₹1,629 every month for 12 months.'
          }
        ]
      },
      {
        id: 'vp-php-22000',
        vpAmount: 22000,
        name: '22,000 Valorant Points',
        priceINR: 18505,
        downPaymentPct: 0,
        downPaymentINR: 0,
        payAfter15DaysPrice: 18505,
        plans: [
          {
            id: 'php-22000-w8',
            name: '₹2,626 × 8 Weeks',
            frequency: 'weekly',
            duration: 8,
            installmentAmount: 2626,
            downPayment: 0,
            balance: 21008,
            totalPayable: 21008,
            description: 'Pay ₹2,626 every week for 8 weeks.'
          },
          {
            id: 'php-22000-w16',
            name: '₹1,563 × 16 Weeks',
            frequency: 'weekly',
            duration: 16,
            installmentAmount: 1563,
            downPayment: 0,
            balance: 25008,
            totalPayable: 25008,
            description: 'Pay ₹1,563 every week for 16 weeks.'
          },
          {
            id: 'php-22000-m8',
            name: '₹3,851 × 8 Months',
            frequency: 'monthly',
            duration: 8,
            installmentAmount: 3851,
            downPayment: 0,
            balance: 30808,
            totalPayable: 30808,
            description: 'Pay ₹3,851 every month for 8 months.'
          },
          {
            id: 'php-22000-m12',
            name: '₹2,018 × 12 Months',
            frequency: 'monthly',
            duration: 12,
            installmentAmount: 2018,
            downPayment: 0,
            balance: 24216,
            totalPayable: 24216,
            description: 'Pay ₹2,018 every month for 12 months.'
          },
          {
            id: 'php-22000-m22',
            name: '₹1,864 × 22 Months',
            frequency: 'monthly',
            duration: 22,
            installmentAmount: 1864,
            downPayment: 0,
            balance: 41008,
            totalPayable: 41008,
            description: 'Pay ₹1,864 every month for 22 months.'
          }
        ]
      }
    ]
  },
  weeklyLateFee: 300,
  monthlyLateFee: 1500
};

export const DEFAULT_ACCOUNT_SETTINGS: AccountFlexibleSettings = {
  category: 'account',
  enabled: true,
  minAmount: 1500,
  slabs: [
    {
      id: 'slab-1',
      name: 'Slab 1 (Up to ₹5,000)',
      minPrice: 0,
      maxPrice: 5000,
      downPaymentPct: 40,
      fixedProfit: 300,
      options: [
        { name: '6 Weeks (Weekly)', frequency: 'weekly', installments: 6, downPaymentPct: 40, fixedProfit: 300 },
        { name: '8 Weeks (Weekly)', frequency: 'weekly', installments: 8, downPaymentPct: 30, fixedProfit: 1000 },
        { name: '4 Months (Monthly)', frequency: 'monthly', installments: 4, downPaymentPct: 40, fixedProfit: 2000 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 30, fixedProfit: 4000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 6000 },
        { name: '16 Months (Monthly)', frequency: 'monthly', installments: 16, downPaymentPct: 10, fixedProfit: 8000 }
      ]
    },
    {
      id: 'slab-2',
      name: 'Slab 2 (₹5,001 to ₹10,000)',
      minPrice: 5001,
      maxPrice: 10000,
      downPaymentPct: 40,
      fixedProfit: 500,
      options: [
        { name: '6 Weeks (Weekly)', frequency: 'weekly', installments: 6, downPaymentPct: 40, fixedProfit: 500 },
        { name: '8 Weeks (Weekly)', frequency: 'weekly', installments: 8, downPaymentPct: 30, fixedProfit: 1500 },
        { name: '4 Months (Monthly)', frequency: 'monthly', installments: 4, downPaymentPct: 40, fixedProfit: 3000 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 30, fixedProfit: 6000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 9000 },
        { name: '16 Months (Monthly)', frequency: 'monthly', installments: 16, downPaymentPct: 10, fixedProfit: 13000 }
      ]
    },
    {
      id: 'slab-3',
      name: 'Slab 3 (₹10,001 to ₹20,000)',
      minPrice: 10001,
      maxPrice: 20000,
      downPaymentPct: 40,
      fixedProfit: 500,
      options: [
        { name: '6 Weeks (Weekly)', frequency: 'weekly', installments: 6, downPaymentPct: 40, fixedProfit: 500 },
        { name: '8 Weeks (Weekly)', frequency: 'weekly', installments: 8, downPaymentPct: 30, fixedProfit: 1000 },
        { name: '12 Weeks (Weekly)', frequency: 'weekly', installments: 12, downPaymentPct: 20, fixedProfit: 3000 },
        { name: '6 Months (Monthly)', frequency: 'monthly', installments: 6, downPaymentPct: 40, fixedProfit: 5000 },
        { name: '9 Months (Monthly)', frequency: 'monthly', installments: 9, downPaymentPct: 30, fixedProfit: 7000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 9000 },
        { name: '16 Months (Monthly)', frequency: 'monthly', installments: 16, downPaymentPct: 10, fixedProfit: 12000 }
      ]
    },
    {
      id: 'slab-4',
      name: 'Slab 4 (₹20,001 to ₹30,000)',
      minPrice: 20001,
      maxPrice: 30000,
      downPaymentPct: 30,
      fixedProfit: 1000,
      options: [
        { name: '8 Weeks (Weekly)', frequency: 'weekly', installments: 8, downPaymentPct: 30, fixedProfit: 1000 },
        { name: '12 Weeks (Weekly)', frequency: 'weekly', installments: 12, downPaymentPct: 20, fixedProfit: 2000 },
        { name: '16 Weeks (Weekly)', frequency: 'weekly', installments: 16, downPaymentPct: 10, fixedProfit: 3500 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 30, fixedProfit: 5000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 10000 },
        { name: '16 Months (Monthly)', frequency: 'monthly', installments: 16, downPaymentPct: 10, fixedProfit: 14000 },
        { name: '19 Months (Monthly)', frequency: 'monthly', installments: 19, downPaymentPct: 10, fixedProfit: 16000 }
      ]
    },
    {
      id: 'slab-5',
      name: 'Slab 5 (₹30,001 to ₹40,000)',
      minPrice: 30001,
      maxPrice: 40000,
      downPaymentPct: 20,
      fixedProfit: 500,
      options: [
        { name: '10 Weeks (Weekly)', frequency: 'weekly', installments: 10, downPaymentPct: 20, fixedProfit: 500 },
        { name: '12 Weeks (Weekly)', frequency: 'weekly', installments: 12, downPaymentPct: 20, fixedProfit: 2000 },
        { name: '16 Weeks (Weekly)', frequency: 'weekly', installments: 16, downPaymentPct: 10, fixedProfit: 3000 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 20, fixedProfit: 5000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 10000 },
        { name: '16 Months (Monthly)', frequency: 'monthly', installments: 16, downPaymentPct: 10, fixedProfit: 14000 },
        { name: '19 Months (Monthly)', frequency: 'monthly', installments: 19, downPaymentPct: 10, fixedProfit: 17000 }
      ]
    },
    {
      id: 'slab-6',
      name: 'Slab 6 (₹40,001 to ₹50,000)',
      minPrice: 40001,
      maxPrice: 50000,
      downPaymentPct: 20,
      fixedProfit: 3000,
      options: [
        { name: '12 Weeks (Weekly)', frequency: 'weekly', installments: 12, downPaymentPct: 20, fixedProfit: 3000 },
        { name: '16 Weeks (Weekly)', frequency: 'weekly', installments: 16, downPaymentPct: 10, fixedProfit: 4000 },
        { name: '20 Weeks (Weekly)', frequency: 'weekly', installments: 20, downPaymentPct: 5, fixedProfit: 5000 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 20, fixedProfit: 6000 },
        { name: '12 Months (Monthly)', frequency: 'monthly', installments: 12, downPaymentPct: 20, fixedProfit: 12000 },
        { name: '14 Months (Monthly)', frequency: 'monthly', installments: 14, downPaymentPct: 10, fixedProfit: 14000 },
        { name: '19 Months (Monthly)', frequency: 'monthly', installments: 19, downPaymentPct: 10, fixedProfit: 19000 }
      ]
    },
    {
      id: 'slab-7',
      name: 'Slab 7 (Above ₹50,000)',
      minPrice: 50001,
      maxPrice: 9999999,
      downPaymentPct: 20,
      fixedProfit: 4000,
      options: [
        { name: '16 Weeks (Weekly)', frequency: 'weekly', installments: 16, downPaymentPct: 20, fixedProfit: 4000 },
        { name: '22 Weeks (Weekly)', frequency: 'weekly', installments: 22, downPaymentPct: 20, fixedProfit: 6000 },
        { name: '28 Weeks (Weekly)', frequency: 'weekly', installments: 28, downPaymentPct: 10, fixedProfit: 7000 },
        { name: '8 Months (Monthly)', frequency: 'monthly', installments: 8, downPaymentPct: 20, fixedProfit: 8000 },
        { name: '10 Months (Monthly)', frequency: 'monthly', installments: 10, downPaymentPct: 20, fixedProfit: 10000 },
        { name: '14 Months (Monthly)', frequency: 'monthly', installments: 14, downPaymentPct: 10, fixedProfit: 14000 },
        { name: '18 Months (Monthly)', frequency: 'monthly', installments: 18, downPaymentPct: 10, fixedProfit: 18000 },
        { name: '24 Months (Monthly)', frequency: 'monthly', installments: 24, downPaymentPct: 5, fixedProfit: 24000 }
      ]
    }
  ],
  weeklyLateFee: 300,
  monthlyLateFee: 1500
};

// Seed or retrieve settings
export async function getVpFlexibleSettings(): Promise<VpFlexibleSettings> {
  try {
    const row = await db.prepare('SELECT settings_json FROM emi_settings WHERE category = ?').get('vp') as any;
    if (row?.settings_json) {
      const parsed = JSON.parse(row.settings_json);
      const existingInMap = new Map<string, any>((parsed.in?.packages || []).map((p: any) => [p.id, p]));
      const mergedIn = DEFAULT_VP_SETTINGS.in.packages.map((dp) => {
        const ep = existingInMap.get(dp.id);
        if (!ep) return dp;
        return {
          ...dp,
          ...ep,
          badge: dp.badge || ep.badge,
          payAfter15DaysPrice: dp.payAfter15DaysPrice || ep.payAfter15DaysPrice,
          plans: dp.plans,
        };
      });
      parsed.in = parsed.in || { enabled: true, packages: [] };
      parsed.in.packages = mergedIn;

      const existingPhpMap = new Map<string, any>((parsed.php?.packages || []).map((p: any) => [p.id, p]));
      const mergedPhp = DEFAULT_VP_SETTINGS.php.packages.map((dp) => {
        const ep = existingPhpMap.get(dp.id);
        if (!ep) return dp;
        return {
          ...dp,
          ...ep,
          badge: dp.badge || ep.badge,
          payAfter15DaysPrice: dp.payAfter15DaysPrice || ep.payAfter15DaysPrice,
          plans: dp.plans,
        };
      });
      parsed.php = parsed.php || { enabled: true, packages: [] };
      parsed.php.packages = mergedPhp;

      return parsed;
    }
    // Seed
    const now = new Date().toISOString();
    const id = 'set_' + crypto.randomBytes(6).toString('hex');
    await db.prepare('INSERT OR REPLACE INTO emi_settings (id, category, settings_json, updated_at) VALUES (?, ?, ?, ?)')
      .run(id, 'vp', JSON.stringify(DEFAULT_VP_SETTINGS), now);
    return DEFAULT_VP_SETTINGS;
  } catch (e) {
    console.error('[getVpFlexibleSettings error]:', e);
    return DEFAULT_VP_SETTINGS;
  }
}

export async function getAccountFlexibleSettings(): Promise<AccountFlexibleSettings> {
  try {
    const row = await db.prepare('SELECT settings_json FROM emi_settings WHERE category = ?').get('account') as any;
    if (row?.settings_json) {
      const parsed = JSON.parse(row.settings_json);
      if (Array.isArray(parsed.slabs) && parsed.slabs.length >= 7) {
        return parsed;
      }
      parsed.slabs = DEFAULT_ACCOUNT_SETTINGS.slabs;
      return parsed;
    }
    // Seed
    const now = new Date().toISOString();
    const id = 'set_' + crypto.randomBytes(6).toString('hex');
    await db.prepare('INSERT OR REPLACE INTO emi_settings (id, category, settings_json, updated_at) VALUES (?, ?, ?, ?)')
      .run(id, 'account', JSON.stringify(DEFAULT_ACCOUNT_SETTINGS), now);
    return DEFAULT_ACCOUNT_SETTINGS;
  } catch (e) {
    console.error('[getAccountFlexibleSettings error]:', e);
    return DEFAULT_ACCOUNT_SETTINGS;
  }
}

export async function saveVpFlexibleSettings(settings: VpFlexibleSettings, adminId: string): Promise<void> {
  const now = new Date().toISOString();
  const existing = await db.prepare('SELECT id FROM emi_settings WHERE category = ?').get('vp') as any;
  const id = existing?.id || ('set_' + crypto.randomBytes(6).toString('hex'));
  await db.prepare(`
    INSERT INTO emi_settings (id, category, settings_json, updated_at, updated_by)
    VALUES (?, 'vp', ?, ?, ?)
    ON CONFLICT(category) DO UPDATE SET
      settings_json = excluded.settings_json,
      updated_at = excluded.updated_at,
      updated_by = excluded.updated_by
  `).run(id, JSON.stringify(settings), now, adminId);
}

export async function saveAccountFlexibleSettings(settings: AccountFlexibleSettings, adminId: string): Promise<void> {
  const now = new Date().toISOString();
  const existing = await db.prepare('SELECT id FROM emi_settings WHERE category = ?').get('account') as any;
  const id = existing?.id || ('set_' + crypto.randomBytes(6).toString('hex'));
  await db.prepare(`
    INSERT INTO emi_settings (id, category, settings_json, updated_at, updated_by)
    VALUES (?, 'account', ?, ?, ?)
    ON CONFLICT(category) DO UPDATE SET
      settings_json = excluded.settings_json,
      updated_at = excluded.updated_at,
      updated_by = excluded.updated_by
  `).run(id, JSON.stringify(settings), now, adminId);
}

// Calculate account payment plans for a given account price
export interface CalculatedAccountPlan {
  id: string;
  name: string;
  frequency: 'weekly' | 'monthly';
  installments: number;
  serviceCost: number;
  downPaymentPct: number;
  downPaymentAmount: number;
  principalBalance: number;
  fixedProfit: number;
  totalPayable: number;
  installmentAmount: number;
  slabName: string;
}

export async function calculateAccountPlans(priceINR: number): Promise<CalculatedAccountPlan[]> {
  const cfg = await getAccountFlexibleSettings();
  if (!cfg.enabled || priceINR < (cfg.minAmount ?? 0)) return [];

  const slab = cfg.slabs.find((s) => priceINR >= s.minPrice && priceINR <= s.maxPrice) || cfg.slabs[cfg.slabs.length - 1];
  if (!slab) return [];

  return slab.options.map((opt, idx) => {
    const dpPct = opt.downPaymentPct ?? slab.downPaymentPct ?? 30;
    const profit = opt.fixedProfit ?? slab.fixedProfit ?? 1000;
    const downPaymentAmount = Math.round(priceINR * (dpPct / 100));
    const principalBalance = priceINR - downPaymentAmount;
    const totalRemainingPayable = principalBalance + profit;
    const totalPayable = downPaymentAmount + totalRemainingPayable;
    const installmentAmount = Math.round(totalRemainingPayable / opt.installments);

    return {
      id: `acc-plan-${opt.frequency}-${opt.installments}-${idx}`,
      name: opt.name,
      frequency: opt.frequency,
      installments: opt.installments,
      serviceCost: priceINR,
      downPaymentPct: dpPct,
      downPaymentAmount,
      principalBalance,
      fixedProfit: profit,
      totalPayable,
      installmentAmount,
      slabName: slab.name
    };
  });
}
