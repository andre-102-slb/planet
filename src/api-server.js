import { createServer } from "http";
import { readFileSync } from "fs";
import { join } from "path";
import { randomBytes } from "crypto";

const PORT = process.env.API_PORT || 4000;

const seed = JSON.parse(
  readFileSync(
    join(__dirname, "../tests/api/fixtures/seed-accounts.json"),
    "utf-8",
  ),
);

let accounts = {};
let transactions = {};

function resetState() {
  accounts = {};
  for (const account of seed.accounts) {
    accounts[account.account_id] = { ...account };
  }
  transactions = {};
}
resetState();

function round2(n) {
  return Math.round(n * 100) / 100;
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Request body must be valid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function createTransfer(body, res) {
  const { from_account, to_account, amount, currency } = body || {};

  if (
    typeof from_account !== "string" ||
    !from_account ||
    typeof to_account !== "string" ||
    !to_account ||
    typeof amount !== "number" ||
    typeof currency !== "string" ||
    !currency
  ) {
    return send(res, 400, {
      error:
        "from_account (string), to_account (string), amount (number) and currency (string) are all required",
    });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return send(res, 400, {
      error: "amount must be a positive, finite number",
    });
  }

  const sender = accounts[from_account];
  if (!sender) {
    return send(res, 404, {
      error: `from_account '${from_account}' not found`,
    });
  }

  const receiver = accounts[to_account];
  if (!receiver) {
    return send(res, 404, { error: `to_account '${to_account}' not found` });
  }

  if (sender.currency !== currency || receiver.currency !== currency) {
    return send(res, 400, {
      error:
        "currency must match both accounts' currency; cross-currency conversion is not supported",
    });
  }

  const transaction_id = `TXN${randomBytes(4).toString("hex").toUpperCase()}`;
  const timestamp = new Date().toISOString();

  if (sender.balance < amount) {
    transactions[transaction_id] = {
      transaction_id,
      from_account,
      to_account,
      amount,
      currency,
      status: "failed",
      timestamp,
    };
    return send(res, 422, {
      transaction_id,
      success: false,
      new_balance: sender.balance,
    });
  }

  sender.balance = round2(sender.balance - amount);
  receiver.balance = round2(receiver.balance + amount);

  transactions[transaction_id] = {
    transaction_id,
    from_account,
    to_account,
    amount,
    currency,
    status: "completed",
    timestamp,
  };

  return send(res, 201, {
    transaction_id,
    success: true,
    new_balance: sender.balance,
  });
}

function getTransaction(transactionId, res) {
  const tx = transactions[transactionId];
  if (!tx) {
    return send(res, 404, {
      error: `transaction '${transactionId}' not found`,
    });
  }
  return send(res, 200, tx);
}

function getBalance(accountId, res) {
  const account = accounts[accountId];
  if (!account) {
    return send(res, 404, { error: `account '${accountId}' not found` });
  }
  return send(res, 200, {
    account_id: account.account_id,
    balance: account.balance,
    currency: account.currency,
  });
}

async function requestHandler(req, res) {
  const path = req.url.split("?")[0];
  const parts = path.split("/").filter(Boolean);

  try {
    if (req.method === "POST" && path === "/__test__/reset") {
      resetState();
      return send(res, 200, { reset: true });
    }

    if (req.method === "POST" && path === "/transactions") {
      const body = await readJsonBody(req);
      return createTransfer(body, res);
    }

    if (
      req.method === "GET" &&
      parts[0] === "transactions" &&
      parts.length === 2
    ) {
      return getTransaction(parts[1], res);
    }

    if (
      req.method === "GET" &&
      parts[0] === "accounts" &&
      parts[2] === "balance" &&
      parts.length === 3
    ) {
      return getBalance(parts[1], res);
    }

    return send(res, 404, { error: "Not Found" });
  } catch (err) {
    return send(res, 400, { error: err.message || "Bad Request" });
  }
}

const server = createServer(requestHandler);

export { server, resetState };

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Mock Banking API running at http://0.0.0.0:${PORT}`);
  });
}
