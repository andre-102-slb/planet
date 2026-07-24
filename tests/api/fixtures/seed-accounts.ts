import seedData from "./seed-accounts.json";
import type { Currency } from "../../ui/utils/constants";

export type SeedAccount = {
  account_id: string;
  balance: number;
  currency: Currency;
};

export const SEED_ACCOUNTS = seedData.accounts as SeedAccount[];

export const [USD_PRIMARY, USD_SECONDARY, EUR_PRIMARY] = SEED_ACCOUNTS;
