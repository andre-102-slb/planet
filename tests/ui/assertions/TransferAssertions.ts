import { expect, type Page } from "@playwright/test";
import { TransferPage } from "../pages/TransferPage";
import type { Currency } from "../utils/constants";

export class TransferAssertions extends TransferPage {
  readonly expectedTransactionId: string;

  constructor(page: Page) {
    super(page);
    this.expectedTransactionId = "TXN98765";
  }

  async expectConfirmationHidden(): Promise<void> {
    await expect(this.confirmationMessage).not.toBeVisible();
  }

  async expectTransferSuccessful(
    transactionId = this.expectedTransactionId,
  ): Promise<void> {
    await expect(this.confirmationMessage).toBeVisible();
    await expect(this.confirmationMessage).toContainText(
      this.pageData.successMessage,
    );
    await expect(this.transactionId).toHaveText(transactionId);
  }

  async expectCurrency(value: Currency): Promise<void> {
    await expect(this.currency).toHaveValue(value);
  }

  async expectFieldHasValidationError(
    field: "fromAccount" | "toAccount" | "amount",
  ): Promise<void> {
    const locator = this[field];
    const message = await locator.evaluate(
      (el) => (el as HTMLInputElement).validationMessage,
    );
    expect(message).not.toBe("");
  }
}
