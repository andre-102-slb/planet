import { describe, it, beforeEach, expect } from "@jest/globals";
import { server } from "../../../src/api-server";
import { BankingComponent } from "../components/banking-component";
import { TransferRequestMocker } from "../mocker/banking-data";
import {
  USD_PRIMARY,
  USD_SECONDARY,
  EUR_PRIMARY,
} from "../fixtures/seed-accounts";
import { Currency } from "../../ui/utils/constants";
import type { TransferRequest } from "../dto";
import {
  assertTransferResponseSchema,
  assertTransactionDetailsSchema,
  assertAccountBalanceSchema,
  assertApiErrorSchema,
} from "../assertions/schema";
import { Status } from "../utils/constants";
import { faker } from "@faker-js/faker";

describe("Banking API Tests", () => {
  const api = new BankingComponent(server);

  beforeEach(async () => {
    await api.reset();
  });

  describe("POST /transactions", () => {
    it("Create a transfer and then get the transaction details", async () => {
      const payloadMock = TransferRequestMocker.createTransferRequest({
        amount: 42.5,
      });
      const createResponse = await api.createTransfer(payloadMock);
      const { transaction_id } = createResponse.body;
      expect(createResponse.status).toBe(201);
      assertTransferResponseSchema(createResponse.body);
      expect(createResponse.body.success).toBe(true);
      expect(createResponse.body.new_balance).toBe(
        USD_PRIMARY.balance - payloadMock.amount,
      );

      const getResponse = await api.getTransaction(transaction_id);
      expect(getResponse.status).toBe(200);
      assertTransactionDetailsSchema(getResponse.body);
      expect(getResponse.body).toEqual({
        transaction_id,
        from_account: payloadMock.from_account,
        to_account: payloadMock.to_account,
        amount: payloadMock.amount,
        currency: payloadMock.currency,
        status: Status.COMPLETED,
        timestamp: getResponse.body.timestamp,
      });
    });

    it("Rejects a transfer with missing amount", async () => {
      const payloadMock = TransferRequestMocker.createTransferRequest({
        amount: undefined,
      });
      const response = await api.createTransfer(payloadMock as TransferRequest);
      expect(response.status).toBe(400);
      assertApiErrorSchema(response.body);
    });

    it("Rejects a transfer with a non-existent from account", async () => {
      const payload = TransferRequestMocker.createTransferRequest({
        from_account: faker.string.alphanumeric(10),
      });

      const response = await api.createTransfer(payload);
      expect(response.status).toBe(404);
      assertApiErrorSchema(response.body);
    });

    it("Rejects a transfer with a non-existent to account", async () => {
      const payload = TransferRequestMocker.createTransferRequest({
        to_account: faker.string.alphanumeric(10),
      });

      const response = await api.createTransfer(payload);
      expect(response.status).toBe(404);
      assertApiErrorSchema(response.body);
    });

    it("Rejects a transfer with a currency that doesn't match either account", async () => {
      const payload = TransferRequestMocker.createTransferRequest({
        from_account: USD_PRIMARY.account_id,
        to_account: EUR_PRIMARY.account_id,
        currency: Currency.USD,
      });

      const response = await api.createTransfer(payload);
      expect(response.status).toBe(400);
      assertApiErrorSchema(response.body);
    });

    it("Rejects a transfer with insufficient funds", async () => {
      const payloadMock = TransferRequestMocker.createTransferRequest({
        from_account: USD_SECONDARY.account_id,
        to_account: USD_PRIMARY.account_id,
        amount: USD_SECONDARY.balance + faker.number.int({ min: 1, max: 1000 }),
      });

      const response = await api.createTransfer(payloadMock);
      expect(response.status).toBe(422);
      assertTransferResponseSchema(response.body);
      expect(response.body.success).toBe(false);
      expect(response.body.new_balance).toBe(USD_SECONDARY.balance);

      const senderBalance = await api.getAccountBalance(
        USD_SECONDARY.account_id,
      );
      expect(senderBalance.body.balance).toBe(USD_SECONDARY.balance);

      const receiverBalance = await api.getAccountBalance(
        USD_PRIMARY.account_id,
      );
      expect(receiverBalance.body.balance).toBe(USD_PRIMARY.balance);

      const transaction = await api.getTransaction(
        response.body.transaction_id,
      );
      expect(transaction.body.status).toBe("failed");
    });
  });

  describe("GET /transactions/:id", () => {
    it("Rejects a request for an unknown transaction id", async () => {
      const response = await api.getTransaction(faker.string.alphanumeric(10));
      expect(response.status).toBe(404);
      assertApiErrorSchema(response.body);
    });
  });

  describe("GET /accounts/:id/balance", () => {
    it("returns the documented schema for a seeded account", async () => {
      const response = await api.getAccountBalance(USD_PRIMARY.account_id);
      expect(response.status).toBe(200);
      assertAccountBalanceSchema(response.body);
      expect(response.body).toEqual({
        account_id: USD_PRIMARY.account_id,
        balance: USD_PRIMARY.balance,
        currency: USD_PRIMARY.currency,
      });
    });

    it("Get account balance for an unknown account id", async () => {
      const response = await api.getAccountBalance(
        faker.string.alphanumeric(10),
      );
      expect(response.status).toBe(404);
      assertApiErrorSchema(response.body);
    });
  });
});
