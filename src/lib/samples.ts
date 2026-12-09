import type { Dataset, Field, Row } from './types';
import { uid } from './utils';

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDataset(name: string, fields: Field[], rows: Row[]): Dataset {
  return { id: uid('data'), name, fields, rows, rowCount: rows.length, source: 'sample' };
}

export interface Sample {
  id: string;
  name: string;
  description: string;
  build: () => Dataset;
}

const CITIES = ['Berlin', 'Tokyo', 'Lisbon', 'Austin', 'Nairobi', 'São Paulo'];
const PRODUCTS = ['Espresso', 'Cold Brew', 'Latte'];
const MONTHS = ['2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12'];

export const SAMPLES: Sample[] = [
  {
    id: 'coffee',
    name: 'Coffee shop sales',
    description: 'Revenue by city, product and month',
    build: () => {
      const random = mulberry32(42);
      const rows: Row[] = [];
      for (const month of MONTHS) {
        for (const city of CITIES) {
          for (const product of PRODUCTS) {
            const base = product === 'Latte' ? 900 : product === 'Cold Brew' ? 650 : 480;
            const seasonal = product === 'Cold Brew' && ['2025-06', '2025-07', '2025-08'].includes(month) ? 1.6 : 1;
            rows.push({
              month,
              city,
              product,
              revenue: Math.round(base * seasonal * (0.6 + random() * 0.9) * 10) / 10,
              orders: Math.round(40 + random() * 120),
            });
          }
        }
      }
      return makeDataset(
        'Coffee shop sales',
        [
          { name: 'month', type: 'date' },
          { name: 'city', type: 'string' },
          { name: 'product', type: 'string' },
          { name: 'revenue', type: 'number' },
          { name: 'orders', type: 'number' },
        ],
        rows,
      );
    },
  },
  {
    id: 'climate',
    name: 'Climate anomalies',
    description: 'Temperature anomaly by year and hemisphere',
    build: () => {
      const random = mulberry32(7);
      const rows: Row[] = [];
      for (let year = 1950; year <= 2024; year += 1) {
        const trend = (year - 1950) * 0.022;
        for (const hemisphere of ['Northern', 'Southern']) {
          const noise = (random() - 0.5) * 0.5;
          rows.push({
            year,
            hemisphere,
            anomaly: Math.round((trend + noise + (hemisphere === 'Northern' ? 0.1 : -0.05)) * 100) / 100,
          });
        }
      }
      return makeDataset(
        'Climate anomalies',
        [
          { name: 'year', type: 'number' },
          { name: 'hemisphere', type: 'string' },
          { name: 'anomaly', type: 'number' },
        ],
        rows,
      );
    },
  },
  {
    id: 'startup',
    name: 'Startup growth',
    description: 'Monthly revenue, users and churn',
    build: () => {
      const random = mulberry32(1234);
      const rows: Row[] = [];
      let users = 1200;
      for (let index = 0; index < 36; index += 1) {
        const month = `2023-${String((index % 12) + 1).padStart(2, '0')}`;
        users = Math.round(users * (1.08 + random() * 0.06));
        const revenue = Math.round(users * (2.1 + random() * 0.8));
        rows.push({
          month,
          users,
          revenue,
          churn: Math.round((1.8 + random() * 2.4) * 10) / 10,
          channel: index % 3 === 0 ? 'Organic' : index % 3 === 1 ? 'Referral' : 'Paid',
        });
      }
      return makeDataset(
        'Startup growth',
        [
          { name: 'month', type: 'date' },
          { name: 'users', type: 'number' },
          { name: 'revenue', type: 'number' },
          { name: 'churn', type: 'number' },
          { name: 'channel', type: 'string' },
        ],
        rows,
      );
    },
  },
];
