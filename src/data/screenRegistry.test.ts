import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_SCREENS,
  EXTENSION_SCREENS,
  SCREEN_MAP,
  SCREEN_REGISTRY,
} from './screenRegistry';

test('SCREEN_REGISTRY contains exactly 60 unique sequential canonical SC IDs', () => {
  assert.equal(SCREEN_REGISTRY.length, 60);
  const ids = new Set(SCREEN_REGISTRY.map((s) => s.id));
  assert.equal(ids.size, 60);

  for (let i = 1; i <= 60; i += 1) {
    const id = `SC-${String(i).padStart(3, '0')}`;
    assert.ok(SCREEN_MAP[id as keyof typeof SCREEN_MAP], `Missing ${id}`);
  }
});

test('Baseline (53) vs Optional Extension X (7) counts match PRD v4.2 strictly', () => {
  assert.equal(BASELINE_SCREENS.length, 53);
  assert.equal(EXTENSION_SCREENS.length, 7);

  const expectedExtensions = ['SC-031', 'SC-032', 'SC-033', 'SC-041', 'SC-050', 'SC-051', 'SC-057'];
  assert.deepEqual(
    EXTENSION_SCREENS.map((s) => s.id),
    expectedExtensions
  );
  for (const ext of EXTENSION_SCREENS) {
    assert.equal(ext.scope, 'X');
    assert.equal(ext.isOptionalExtension, true);
    assert.ok(ext.proposedRoute.startsWith('/extensions/'), `${ext.id} must be isolated under /extensions/`);
  }
});

test('Previously mismatched PRD screens are accurately remapped', () => {
  assert.equal(SCREEN_MAP['SC-029'].name, 'Application Status');
  assert.equal(SCREEN_MAP['SC-030'].name, 'Distributor Overview');
  assert.equal(SCREEN_MAP['SC-034'].name, 'Distributor Orders');
  assert.equal(SCREEN_MAP['SC-035'].name, 'Distributor Order Detail');
  assert.equal(SCREEN_MAP['SC-038'].name, 'Cashback');
  assert.equal(SCREEN_MAP['SC-039'].name, 'Cashback History');
  assert.equal(SCREEN_MAP['SC-040'].name, 'Verification / KYC');
  assert.equal(SCREEN_MAP['SC-042'].name, 'Distributor Profile');
  assert.equal(SCREEN_MAP['SC-043'].name, 'Support');
  assert.equal(SCREEN_MAP['SC-052'].name, 'Referral Hierarchy');
  assert.equal(SCREEN_MAP['SC-053'].name, 'Cashback Ledger');
  assert.equal(SCREEN_MAP['SC-054'].name, 'Cashback Approvals');
});

test('Experience portal screen totals match PRD breakdown (14, 7, 7, 15, 17)', () => {
  const counts = SCREEN_REGISTRY.reduce(
    (acc, screen) => {
      acc[screen.portal] = (acc[screen.portal] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  assert.equal(counts.public, 14);
  assert.equal(counts.commerce, 7);
  assert.equal(counts.customer, 7);
  assert.equal(counts.distributor, 15);
  assert.equal(counts.admin, 17);
});
