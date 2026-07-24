import { faker } from "@faker-js/faker";
import type { TransferRequest } from "../dto";
import { USD_PRIMARY, USD_SECONDARY } from "../fixtures/seed-accounts";

export class TransferRequestMocker {
  static createTransferRequest(
    data?: Partial<TransferRequest>,
  ): TransferRequest {
    return {
      from_account: USD_PRIMARY.account_id,
      to_account: USD_SECONDARY.account_id,
      amount: faker.number.float({ min: 1, max: 100, fractionDigits: 2 }),
      currency: USD_PRIMARY.currency,
      ...data,
    };
  }
}
