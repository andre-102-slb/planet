import { type Page } from "@playwright/test";
import { TransferDataLocators } from "../locators";
import { TransferFunds } from "../dto";

export class TransferPage extends TransferDataLocators {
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
