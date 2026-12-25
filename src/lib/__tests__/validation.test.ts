import { describe, expect, it } from 'vitest';
import {
  calculateEstimatedTotal,
  calculateMonthlyNet,
  generateReferenceNumber,
  isValidStatusTransition,
  step4FundingSchema,
} from '../validation';

describe('Civic Meridian Grant validation helpers', () => {
  it('computes monthly net household income correctly', () => {
    expect(calculateMonthlyNet(3500, 1400, 1100)).toBe(1000);
    expect(calculateMonthlyNet(2000, 1500, 900)).toBe(-400);
  });

  it('sums itemized cost rows accurately', () => {
    expect(calculateEstimatedTotal([{ amount: 12000 }, { amount: 4500 }, { amount: 3500 }])).toBe(20000);
  });

  it('generates formatted CMGF reference numbers', () => {
    const ref = generateReferenceNumber(10482);
    expect(ref).toMatch(/^CMGF-\d{4}-10482$/);
  });

  it('enforces $10,000–$50,000 grant funding bounds', () => {
    const tooLow = step4FundingSchema.safeParse({
      requested_amount: 5000,
      primary_category: 'Housing Stability & Expenses',
      intended_use: 'Cover rent arrears and utility bills for four months.',
      estimated_costs: [{ id: '1', label: 'Rent', amount: 5000, notes: '' }],
      amount_explanation: 'Based on landlord balance notice and utility arrears.',
      expected_outcome: 'Prevents displacement and stabilizes monthly housing.',
    });
    expect(tooLow.success).toBe(false);

    const valid = step4FundingSchema.safeParse({
      requested_amount: 25000,
      primary_category: 'Housing Stability & Expenses',
      intended_use: 'Cover rent arrears and utility bills for four months.',
      estimated_costs: [{ id: '1', label: 'Rent', amount: 25000, notes: '' }],
      amount_explanation: 'Based on landlord balance notice and utility arrears.',
      expected_outcome: 'Prevents displacement and stabilizes monthly housing.',
    });
    expect(valid.success).toBe(true);
  });

  it('guards lifecycle status transitions', () => {
    expect(isValidStatusTransition('Submitted', 'Under Review')).toBe(true);
    expect(isValidStatusTransition('Draft', 'Payment Completed')).toBe(false);
    expect(isValidStatusTransition('Approved', 'Award Processing')).toBe(true);
  });
});
