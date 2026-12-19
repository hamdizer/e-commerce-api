import { describe, expect, it } from "vitest";
import { db, resetDb } from "../src/db";
import {
  computeTotals,
  isPriceLockActive,
  lastSinglePenDispatch,
} from "../src/lib/pricing";
import type { Order } from "../src/types";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-01-20T10:00:00Z");

describe("isPriceLockActive", () => {
  it("is off when there was no previous single pen", () => {
    expect(isPriceLockActive(null, now)).toBe(false);
  });
  it("is on 24 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 24 * DAY), now)).toBe(
      true,
    );
  });
  it("is off exactly 25 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY), now)).toBe(
      false,
    );
  });
  it("is off 25 days and 1 hour after dispatch", () => {
    const dispatched = new Date(now.getTime() - 25 * DAY - 60 * 60 * 1000);
    expect(isPriceLockActive(dispatched, now)).toBe(false);
  });
});

describe("lastSinglePenDispatch", () => {
  const order = (
    id: number,
    dispatchedAt: string | null,
    productId: number,
  ): Order => ({
    id,
    userId: "u_alice",
    status: dispatchedAt ? "dispatched" : "pending",
    lines: [{ productId, quantity: 1, unitPrice: "109.00" }],
    subtotal: "109.00",
    vat: "0.00",
    delivery: "0.00",
    total: "109.00",
    createdAt: new Date("2027-01-01T00:00:00Z"),
    dispatchedAt: dispatchedAt ? new Date(dispatchedAt) : null,
    paymentId: dispatchedAt ? `pay-${id}` : null,
  });

  it("returns the latest single-pen dispatch, not the first dispatched order", () => {
    const orders = [
      order(1, "2027-01-10T00:00:00Z", 1),
      order(2, "2027-01-19T00:00:00Z", 3),
      order(3, "2027-01-15T00:00:00Z", 2),
    ];

    expect(lastSinglePenDispatch(orders, db.products)?.toISOString()).toBe(
      "2027-01-15T00:00:00.000Z",
    );
  });
});

describe("computeTotals", () => {
  resetDb();

  it("adds delivery to a zero-VAT order", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "109.00" }],
      db.products,
      "4.99",
    );
    expect(t).toEqual({
      subtotal: "109.00",
      vat: "0.00",
      delivery: "4.99",
      total: "113.99",
    });
  });

  it("works out the VAT included in a 20% item", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 1, unitPrice: "12.00" }],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("2.00");
    expect(t.total).toBe("16.99");
  });

  it("formats totals to two decimals when arithmetic has floating-point noise", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 3, unitPrice: "0.10" }],
      db.products,
      "0.10",
    );
    expect(t).toEqual({
      subtotal: "0.30",
      vat: "0.05",
      delivery: "0.10",
      total: "0.40",
    });
  });
});
