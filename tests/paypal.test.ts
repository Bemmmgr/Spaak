import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { generateAccessToken, paypal } from "@/lib/paypal";

// The PayPal REST API is replaced by a fetch double: these tests check the
// requests this module sends and how it reads the answers, without a network.

type Call = { url: string; init: RequestInit };
let calls: Call[];
let answers: Response[];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  calls = [];
  answers = [];
  process.env.PAYPAL_CLIENT_ID = "client-id";
  process.env.PAYPAL_APP_SECRET = "app-secret";
  jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    calls.push({ url: String(input), init: init ?? {} });
    const answer = answers.shift();
    if (!answer) throw new Error("Unexpected request");
    return answer;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("PayPal client", () => {
  test("gets an access token with the client credentials", async () => {
    answers.push(json({ access_token: "token-123" }));

    await expect(generateAccessToken()).resolves.toBe("token-123");

    expect(calls[0].url).toMatch(/\/v1\/oauth2\/token$/);
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Basic ${Buffer.from("client-id:app-secret").toString("base64")}`);
    expect(calls[0].init.body).toBe("grant_type=client_credentials");
  });

  test("creates an order for the amount, with two decimals", async () => {
    answers.push(json({ access_token: "token-123" }), json({ id: "ORDER-1", status: "CREATED" }));

    await expect(paypal.createOrder(10)).resolves.toEqual({ id: "ORDER-1", status: "CREATED" });

    expect(calls[1].url).toMatch(/\/v2\/checkout\/orders$/);
    expect((calls[1].init.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
    const body = JSON.parse(String(calls[1].init.body));
    expect(body.intent).toBe("CAPTURE");
    expect(body.purchase_units[0].amount.value).toBe("10.00");
  });

  test("captures payment for an order", async () => {
    answers.push(json({ access_token: "token-123" }), json({ id: "ORDER-1", status: "COMPLETED" }));

    await expect(paypal.capturePayment("ORDER-1")).resolves.toHaveProperty("status", "COMPLETED");
    expect(calls[1].url).toMatch(/\/v2\/checkout\/orders\/ORDER-1\/capture$/);
  });

  test("refunds part of a capture, with a request id so a retry cannot refund twice", async () => {
    answers.push(json({ access_token: "token-123" }), json({ id: "REFUND-1", status: "COMPLETED" }));

    await expect(paypal.refundCapture("CAP-1", "19.95", "refund-row-1")).resolves.toEqual({ id: "REFUND-1", status: "COMPLETED" });
    expect(calls[1].url).toMatch(/\/v2\/payments\/captures\/CAP-1\/refund$/);
    expect((calls[1].init.headers as Record<string, string>)["PayPal-Request-Id"]).toBe("refund-row-1");
    expect(JSON.parse(String(calls[1].init.body))).toEqual({ amount: { value: "19.95", currency_code: "EUR" } });
  });

  test("finds the capture of an order captured before its id was stored", async () => {
    answers.push(json({ access_token: "token-123" }), json({ purchase_units: [{ payments: { captures: [{ id: "CAP-9" }] } }] }));
    await expect(paypal.getCaptureId("ORDER-1")).resolves.toBe("CAP-9");
    expect(calls[1].url).toMatch(/\/v2\/checkout\/orders\/ORDER-1$/);
  });

  test("turns a PayPal error into a readable message", async () => {
    answers.push(
      json({ access_token: "token-123" }),
      json(
        { name: "UNPROCESSABLE_ENTITY", message: "The requested action could not be performed.", debug_id: "abc", details: [{ issue: "ORDER_ALREADY_CAPTURED" }] },
        422,
      ),
    );

    await expect(paypal.capturePayment("ORDER-1")).rejects.toThrow(
      "The requested action could not be performed. ORDER_ALREADY_CAPTURED Debug ID: abc",
    );
  });

  test("reports a non-JSON error body as it is", async () => {
    answers.push(new Response("Service unavailable", { status: 503 }));
    await expect(generateAccessToken()).rejects.toThrow("Service unavailable");
  });
});
