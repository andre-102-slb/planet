import { faker } from "@faker-js/faker";
import { TransferFunds } from "../dto";
import { Currency } from "../utils/constants";

export class TransferFundsMocker {
  static createTransferFunds(data?: Partial<TransferFunds>): TransferFunds {
    // Create random data for transfer funds
    return {
      fromAccount: faker.string.alphanumeric(10),
      toAccount: faker.string.alphanumeric(10),
      amount: faker.number.int({ min: 1, max: 1000000 }),
      currency: faker.helpers.enumValue(Currency),
      ...data,
    };
  }
}
