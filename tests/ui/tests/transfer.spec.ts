import { test } from "@playwright/test";
import { TransferPage } from "../pages/TransferPage";
import { TransferFundsMocker } from "../fixtures/transfer-data";
import { Currency } from "../utils/constants";
import { TransferAssertions } from "../assertions/TransferAssertions";

test.describe("Online Banking - Fund Transfer", () => {
  let transferPageAssertions: TransferAssertions;
  let transferPage: TransferPage;

  test.beforeEach(async ({ page }) => {
    transferPageAssertions = new TransferAssertions(page);
    transferPage = new TransferPage(page);
    await page.goto("index.html");
  });

  test("initial state: confirmation message is hidden before submitting", async () => {
    await transferPageAssertions.expectConfirmationHidden();
  });

  test("happy path: a valid transfer shows the success message and transaction id", async () => {
    const data = TransferFundsMocker.createTransferFunds();
    await transferPage.transfer({ ...data, currency: Currency.USD });
    await transferPageAssertions.expectTransferSuccessful();
  });

  test("required fields: submitting an empty form does not show confirmation", async () => {
    await transferPage.submitButton.click();
    await transferPageAssertions.expectConfirmationHidden();
    await transferPageAssertions.expectFieldHasValidationError("fromAccount");
  });

  test("required fields: missing 'amount' blocks the transfer", async () => {
    const { fromAccount, toAccount } =
      TransferFundsMocker.createTransferFunds();
    await transferPage.fillForm({ fromAccount, toAccount });
    await transferPage.submitButton.click();
    await transferPageAssertions.expectConfirmationHidden();
    await transferPageAssertions.expectFieldHasValidationError("amount");
  });

  test("currency: user can select EUR and still complete the transfer", async () => {
    const data = TransferFundsMocker.createTransferFunds({
      currency: Currency.EUR,
    });
    await transferPage.fillForm(data);
    await transferPageAssertions.expectCurrency(Currency.EUR);
    await transferPage.submitButton.click();
    await transferPageAssertions.expectTransferSuccessful();
  });

  test("currency: defaults to USD", async () => {
    await transferPageAssertions.expectCurrency(Currency.USD);
  });

  test("validation: a decimal amount is rejected by the number field's default step", async () => {
    const data = TransferFundsMocker.createTransferFunds({ amount: 150.5 });
    await transferPage.fillForm(data);
    await transferPageAssertions.expectFieldHasValidationError("amount");
  });

  test("negative amount is wrongly accepted by the mock (documents missing validation)", async () => {
    const data = TransferFundsMocker.createTransferFunds({ amount: -100 });
    await transferPage.transfer(data);
    await transferPageAssertions.expectTransferSuccessful();
  });
});
