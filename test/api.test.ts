import { beforeEach, describe, expect, it } from "vitest";
import { app, WEBHOOK_SECRET } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("API", () => {
  it("lists products", async () => {
    const res = await app.request("/products");
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: unknown[] };
    expect(json.data.length).toBe(4);
  });

  it("refuses to place an order without a user", async () => {
    const res = await post("/orders", { lines: [{ productId: 1, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("places an order at the standard price for a first-time customer", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { data: { total: string; status: string } };
    expect(json.data.status).toBe("pending");
    expect(json.data.total).toBe("153.99");
  });

  it("rejects an unknown product", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 999, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });

  it.each([0, -1, 1.5])("rejects quantity %s", async (quantity) => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });

  it("awards the referral reward only once for the first order", async () => {
    const orderResponse = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_bob" },
    );
    const { data: order } = (await orderResponse.json()) as {
      data: { id: number };
    };
    const webhook = (paymentId: string) =>
      post(
        "/webhooks/payment",
        { orderId: order.id, paymentId, status: "paid" },
        { "x-webhook-secret": WEBHOOK_SECRET },
      );

    expect((await webhook("pay-first")).status).toBe(200);
    expect(db.users.find((user) => user.id === "u_alice")?.credit).toBe("5.00");

    expect((await webhook("pay-replay")).status).toBe(200);
    expect(db.users.find((user) => user.id === "u_alice")?.credit).toBe("5.00");
    expect(
      db.orders.find((savedOrder) => savedOrder.id === order.id)?.paymentId,
    ).toBe("pay-first");
  });

  it("does not award a referral reward for a later order", async () => {
    await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_bob" },
    );
    const secondOrderResponse = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_bob" },
    );
    const { data: secondOrder } = (await secondOrderResponse.json()) as {
      data: { id: number };
    };

    await post(
      "/webhooks/payment",
      { orderId: secondOrder.id, paymentId: "pay-second", status: "paid" },
      { "x-webhook-secret": WEBHOOK_SECRET },
    );

    expect(db.users.find((user) => user.id === "u_alice")?.credit).toBe("0.00");
  });
});
