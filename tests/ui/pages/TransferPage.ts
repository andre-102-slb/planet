import { Page, Locator } from "@playwright/test";
import { transferDataLocators } from "../locators";
import { TransferFunds } from "../dto";

export class TransferPage {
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
    this.fromAccount = page.getByTestId(transferDataLocators.fromAccount);
    this.toAccount = page.getByTestId(transferDataLocators.toAccount);
    this.amount = page.getByTestId(transferDataLocators.amount);
    this.currency = page.getByTestId(transferDataLocators.currency);
    this.submitButton = page.getByRole("button", { name: "Transfer Funds" });
    this.confirmationMessage = page.getByTestId(
      transferDataLocators.confirmationMessage,
    );
    this.transactionId = page.getByTestId(transferDataLocators.transactionId);
  }

  async fillForm(data: Partial<TransferFunds>): Promise<void> {
    if (data.fromAccount !== undefined)
      await this.fromAccount.fill(data.fromAccount);
    if (data.toAccount !== undefined) await this.toAccount.fill(data.toAccount);
    if (data.amount !== undefined) await this.amount.fill(String(data.amount));
    if (data.currency) await this.currency.selectOption(data.currency);
  }

  async transfer(data: Partial<TransferFunds>): Promise<void> {
    await this.fillForm(data);
    await this.submitButton.click();
  }
}
