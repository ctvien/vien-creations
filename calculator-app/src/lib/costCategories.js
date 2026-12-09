// Categorical slots (fixed order, validated reference palette). Assigned by
// cost category, never by rank, so a category keeps its colour everywhere.
export const COST_COLORS = {
  materials: 'var(--series-1)',
  packaging: 'var(--series-2)',
  labour: 'var(--series-3)',
  machine: 'var(--series-4)',
  overhead: 'var(--series-5)',
  fees: 'var(--series-6)',
  shipping: 'var(--series-7)',
};

export const COST_LABELS = {
  materials: 'Materials',
  packaging: 'Packaging & consumables',
  labour: 'Labour',
  machine: 'Laser machine',
  overhead: 'Overhead',
  fees: 'Channel fees',
  shipping: 'Shipping (net)',
};
