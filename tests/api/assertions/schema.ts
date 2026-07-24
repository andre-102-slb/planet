import { jestExpect as expect } from "@jest/expect";

export function assertTransferResponseSchema(body: any): void {
  expect(body).toEqual(
    expect.objectContaining({
      transaction_id: expect.any(String),
      success: expect.any(Boolean),
      new_balance: expect.any(Number),
    }),
  );
}

export function assertTransactionDetailsSchema(body: any): void {
  expect(body).toEqual(
    expect.objectContaining({
      transaction_id: expect.any(String),
      from_account: expect.any(String),
      to_account: expect.any(String),
      amount: expect.any(Number),
      currency: expect.any(String),
      timestamp: expect.any(String),
    }),
  );
  expect(["completed", "failed"]).toContain(body.status);
  expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
}

export function assertAccountBalanceSchema(body: any): void {
  expect(body).toEqual(
    expect.objectContaining({
      account_id: expect.any(String),
      balance: expect.any(Number),
      currency: expect.any(String),
    }),
  );
}

export function assertApiErrorSchema(body: any): void {
  expect(body).toEqual(
    expect.objectContaining({
      error: expect.any(String),
    }),
  );
  expect(body.error.length).toBeGreaterThan(0);
}
