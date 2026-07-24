import type { Server } from "node:http";
import request from "supertest";
import type { TransferRequest } from "../dto";

export class BankingComponent {
  static endpoints = {
    transfer: "/transactions",
    getTransaction: (transactionId: string) => `/transactions/${transactionId}`,
    getBalance: (accountId: string) => `/accounts/${accountId}/balance`,
    reset: "/__test__/reset",
  };

  constructor(private readonly server: Server) {}

  async createTransfer(payload: TransferRequest): Promise<any> {
    const response = await request(this.server)
      .post(BankingComponent.endpoints.transfer)
      .send(payload);
    return response;
  }

  async getTransaction(transactionId: string): Promise<any> {
    const response = await request(this.server).get(
      BankingComponent.endpoints.getTransaction(transactionId),
    );
    return response;
  }

  async getAccountBalance(accountId: string): Promise<any> {
    const response = await request(this.server).get(
      BankingComponent.endpoints.getBalance(accountId),
    );
    return response;
  }

  async reset(): Promise<any> {
    const response = await request(this.server).post(
      BankingComponent.endpoints.reset,
    );
    return response;
  }
}
