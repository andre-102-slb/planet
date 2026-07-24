import { createServer } from "http";
import { readFileSync } from "fs";
import { join } from "path";
import { randomBytes, createHmac } from "crypto";

const PORT = process.env.API_PORT || 4000;

// Secret shared by every process (jest globalSetup + workers) so tokens are
// stateless: any process can verify a token issued by another one.
const AUTH_SECRET = process.env.AUTH_SECRET || "planet-interview-auth-secret";
const TOKEN_TTL_SECONDS = Number(process.env.AUTH_TOKEN_TTL_SECONDS || 3600);

const seed = JSON.parse(
  readFileSync(
    join(__dirname, "../tests/api/fixtures/seed-accounts.json"),
    "utf-8",
  ),
);

const authUsers = JSON.parse(
  readFileSync(join(__dirname, "../tests/api/fixtures/auth-users.json"), "utf-8"),
).users;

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

function signToken(username, expiresAtMs) {
  const payload = Buffer.from(
    JSON.stringify({ sub: username, exp: expiresAtMs }),
  ).toString("base64url");
  const signature = createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  const [payload, signature] = String(token).split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  if (signature !== expected) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (typeof claims.exp !== "number" || claims.exp <= Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}

function login(body, res) {
  const { username, password } = body || {};
  if (
    typeof username !== "string" ||
    !username ||
    typeof password !== "string" ||
    !password
  ) {
    return send(res, 400, {
      error: "username (string) and password (string) are both required",
    });
  }

  const user = authUsers.find(
    (candidate) =>
      candidate.username === username && candidate.password === password,
  );
  if (!user) {
    return send(res, 401, { error: "invalid credentials" });
  }

  const expiresAtMs = Date.now() + TOKEN_TTL_SECONDS * 1000;
  return send(res, 200, {
    access_token: signToken(username, expiresAtMs),
    token_type: "Bearer",
    expires_in: TOKEN_TTL_SECONDS,
  });
}

function authenticate(req, res) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    send(res, 401, { error: "missing bearer token" });
    return null;
  }
  const claims = verifyToken(token);
  if (!claims) {
    send(res, 401, { error: "invalid or expired token" });
    return null;
  }
  return claims;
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
    // Public routes: auth itself and the test-only reset hook.
    if (req.method === "POST" && path === "/auth/login") {
      const body = await readJsonBody(req);
      return login(body, res);
    }

    if (req.method === "POST" && path === "/__test__/reset") {
      resetState();
      return send(res, 200, { reset: true });
    }

    // Everything below requires a valid bearer token.
    if (!authenticate(req, res)) return;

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
