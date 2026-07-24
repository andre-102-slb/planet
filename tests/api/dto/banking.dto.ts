import { Currency } from "../../ui/utils/constants";

export type TransferRequest = {
  from_account: string;
  to_account: string;
  amount: number;
  currency: Currency;
};

export type TransferResponse = {
  transaction_id: string;
  success: boolean;
  new_balance: number;
};

export type TransactionStatus = "completed" | "failed";

export type TransactionDetails = {
  transaction_id: string;
  from_account: string;
  to_account: string;
  amount: number;
  currency: Currency;
  status: TransactionStatus;
  timestamp: string;
};

export type AccountBalance = {
  account_id: string;
  balance: number;
  currency: Currency;
};

export type ApiError = {
  error: string;
};
