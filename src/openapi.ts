export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: " API",
    version: "1.0.0",
    description: "API for products, orders, and payment notifications.",
  },
  servers: [{ url: "/" }],
  paths: {
    "/products": {
      get: {
        summary: "List products",
        responses: {
          "200": {
            description: "Product list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["data"],
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/orders": {
      post: {
        summary: "Create an order",
        security: [{ UserIdHeader: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateOrder" },
            },
          },
        },
        responses: {
          "201": {
            description: "Order created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OrderResult" },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
        },
      },
    },
    "/orders/{id}": {
      get: {
        summary: "Get an order",
        security: [{ UserIdHeader: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          "200": {
            description: "Order details",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OrderResult" },
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "404": { $ref: "#/components/responses/NotFound" },
        },
      },
    },
    "/webhooks/payment": {
      post: {
        summary: "Process a payment notification",
        security: [{ WebhookSecret: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PaymentWebhook" },
            },
          },
        },
        responses: {
          "200": {
            description: "Notification processed",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["ok"],
                  properties: { ok: { type: "boolean" } },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "404": { $ref: "#/components/responses/NotFound" },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      UserIdHeader: {
        type: "apiKey",
        in: "header",
        name: "x-user-id",
        description: "Mock authenticated user ID.",
      },
      WebhookSecret: {
        type: "apiKey",
        in: "header",
        name: "x-webhook-secret",
        description: "Mock webhook shared secret.",
      },
    },
    schemas: {
      Product: {
        type: "object",
        required: [
          "id",
          "name",
          "standardPrice",
          "lockPrice",
          "vatRate",
          "singlePen",
        ],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          standardPrice: { $ref: "#/components/schemas/Money" },
          lockPrice: {
            type: "string",
            pattern: "^\\d+\\.\\d{2}$",
            nullable: true,
          },
          vatRate: { type: "integer", enum: [0, 20] },
          singlePen: { type: "boolean" },
        },
      },
      Money: {
        type: "string",
        pattern: "^\\d+\\.\\d{2}$",
        example: "12.00",
      },
      OrderLineInput: {
        type: "object",
        required: ["productId", "quantity"],
        properties: {
          productId: { type: "integer" },
          quantity: { type: "integer", minimum: 1 },
        },
      },
      CreateOrder: {
        type: "object",
        required: ["lines"],
        properties: {
          lines: {
            type: "array",
            minItems: 1,
            items: { $ref: "#/components/schemas/OrderLineInput" },
          },
        },
      },
      OrderLine: {
        allOf: [
          { $ref: "#/components/schemas/OrderLineInput" },
          {
            type: "object",
            required: ["unitPrice"],
            properties: {
              unitPrice: { $ref: "#/components/schemas/Money" },
            },
          },
        ],
      },
      Order: {
        type: "object",
        required: [
          "id",
          "userId",
          "status",
          "lines",
          "subtotal",
          "vat",
          "delivery",
          "total",
          "createdAt",
          "dispatchedAt",
          "paymentId",
        ],
        properties: {
          id: { type: "integer" },
          userId: { type: "string" },
          status: {
            type: "string",
            enum: ["pending", "paid", "dispatched", "cancelled"],
          },
          lines: {
            type: "array",
            items: { $ref: "#/components/schemas/OrderLine" },
          },
          subtotal: { $ref: "#/components/schemas/Money" },
          vat: { $ref: "#/components/schemas/Money" },
          delivery: { $ref: "#/components/schemas/Money" },
          total: { $ref: "#/components/schemas/Money" },
          createdAt: { type: "string", format: "date-time" },
          dispatchedAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
          paymentId: {
            type: "string",
            nullable: true,
          },
        },
      },
      OrderResult: {
        type: "object",
        required: ["data"],
        properties: {
          data: { $ref: "#/components/schemas/Order" },
        },
      },
      PaymentWebhook: {
        type: "object",
        required: ["orderId", "paymentId", "status"],
        properties: {
          orderId: { type: "integer" },
          paymentId: { type: "string", minLength: 1 },
          status: { type: "string", enum: ["paid", "failed"] },
        },
      },
      Error: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string" } },
      },
    },
    responses: {
      BadRequest: {
        description: "Invalid request",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
      Unauthorized: {
        description: "Unauthorised",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
      NotFound: {
        description: "Not found",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
    },
  },
};
