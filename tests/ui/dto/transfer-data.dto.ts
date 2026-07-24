import { Currency } from "../utils/constants";

export type TransferFunds = {
  fromAccount: string;
  toAccount: string;
  amount: number;
  currency: Currency;
};
