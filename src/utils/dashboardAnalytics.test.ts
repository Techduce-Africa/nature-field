import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_ORDERS } from '../data/mockData';
import { buildOrderTrendPoints, filterOrdersByRange } from '../components/DashboardAnalytics';

test('dashboard order windows anchor to the latest fixture date and omit invalid timestamps', () => {
  const orders = [
    { ...SEED_ORDERS[0], id: 'old', createdAt: '2026-11-01T10:00:00Z' },
    { ...SEED_ORDERS[0], id: 'recent', createdAt: '2026-11-18T10:00:00Z' },
    { ...SEED_ORDERS[0], id: 'latest', createdAt: '2026-11-22T10:00:00Z' },
    { ...SEED_ORDERS[0], id: 'invalid', createdAt: 'not-a-date' },
  ];

  assert.deepEqual(
    filterOrdersByRange(orders, '7d').map((order) => order.id),
    ['recent', 'latest']
  );
  assert.deepEqual(
    filterOrdersByRange(orders, '30d').map((order) => order.id),
    ['old', 'recent', 'latest']
  );
});

test('order trend groups channel totals by day in chronological order', () => {
  const reversedOrders = [...SEED_ORDERS].reverse();
  const points = buildOrderTrendPoints(reversedOrders, '30d', 'retail_customer');

  assert.equal(points.length, 4);
  assert.equal(points[0].primaryValue, 16300);
  assert.equal(points[1].secondaryValue, 39300);
  assert.equal(points[2].secondaryValue, 19900);
  assert.equal(points[3].primaryValue, 4500);
});
