import { type Locator, type Page } from "@playwright/test";

export class TransferDataLocators {
  readonly page: Page;
  readonly heading: Locator;
  readonly fromAccount: Locator;
  readonly toAccount: Locator;
  readonly amount: Locator;
  readonly currency: Locator;
  readonly submitButton: Locator;
  readonly confirmationMessage: Locator;
  readonly transactionId: Locator;
  readonly pageData: {
    heading: string;
    successMessage: string;
  } = {
    heading: "Fund Transfer",
    successMessage: "Transfer Successful!",
  };  

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", {
      level: 2,
      name: this.pageData.heading,
    });
    this.fromAccount = page.getByTestId("fromAccount");
    this.toAccount = page.getByTestId("toAccount");
    this.amount = page.getByTestId("amount");
    this.currency = page.getByTestId("currency");
    this.submitButton = page.getByRole("button", { name: "Transfer Funds" });
    this.confirmationMessage = page.getByTestId("confirmationMessage");
    this.transactionId = page.getByTestId("transactionId");
  }
}
