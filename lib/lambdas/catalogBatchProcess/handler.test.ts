import { type SQSEvent, type SQSRecord } from "aws-lambda";

// ---- Mock env ----
const ENV = {
  PRODUCTS_TABLE: "products",
  STOCK_TABLE: "stocks",
  REGION: "eu-west-1",
  TOPIC_ARN: "arn:aws:sns:eu-west-1:123456789012:new-products",
};
process.env.PRODUCTS_TABLE = ENV.PRODUCTS_TABLE;
process.env.STOCK_TABLE = ENV.STOCK_TABLE;
process.env.REGION = ENV.REGION;
process.env.TOPIC_ARN = ENV.TOPIC_ARN;

jest.useFakeTimers();
jest.setSystemTime(new Date("2025-01-01T12:34:56.000Z"));

jest.mock("node:crypto", () => ({
  randomUUID: jest.fn(() => "uuid-1234"),
}));

const docSendMock = jest.fn();
const snsSendMock = jest.fn();

jest.mock("@aws-sdk/lib-dynamodb", () => {
  class TransactWriteCommand {
    public input: any;
    constructor(input: any) { this.input = input; }
  }
  return {
    TransactWriteCommand,
    DynamoDBDocumentClient: {
      from: jest.fn(() => ({ send: docSendMock })),
    },
  };
});

jest.mock("@aws-sdk/client-dynamodb", () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({})),
}));

jest.mock("@aws-sdk/client-sns", () => {
  class PublishCommand {
    public input: any;
    constructor(input: any) { this.input = input; }
  }
  return {
    SNSClient: jest.fn().mockImplementation(() => ({ send: snsSendMock })),
    PublishCommand,
  };
});

import {
  ProductError,
  DBError,
  TransactionCanceledException,
  ConditionalCheckFailedException,
  BadRequestError,
} from "../../utils/errors";
import * as SUT from "./handler";

const mkRecord = (overrides: Partial<SQSRecord> = {}): SQSRecord => ({
  messageId: overrides.messageId ?? "mid-1",
  body: overrides.body ?? JSON.stringify({
    title: "Zelda",
    description: "Adventure game",
    price: 59.99,
    count: 3,
    platform: "switch",
  }),
  awsRegion: "eu-west-1",
  md5OfBody: "",
  eventSource: "aws:sqs",
  eventSourceARN: "arn:aws:sqs:…",
  attributes: {} as any,
  messageAttributes: {} as any,
  receiptHandle: "rh",
  ...overrides,
});

describe("processRecord", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates stock & product in a transaction and publishes SNS (happy path)", async () => {
    docSendMock.mockResolvedValueOnce({}); // TransactWrite ok
    snsSendMock.mockResolvedValueOnce({}); // Publish ok

    const rec = mkRecord();
    const { newProduct } = await SUT.processRecord(rec);

    // DynamoDB write was called as a single transaction with two Put items
    expect(docSendMock).toHaveBeenCalledTimes(1);
    const transactArg = docSendMock.mock.calls[0][0]; // TransactWriteCommand instance
    expect(transactArg).toHaveProperty("input.ClientRequestToken", "uuid-1234");
    expect(transactArg.input.TransactItems).toHaveLength(2);

    const [stockPut, productPut] = transactArg.input.TransactItems;
    expect(stockPut.Put.TableName).toBe(ENV.STOCK_TABLE);
    expect(productPut.Put.TableName).toBe(ENV.PRODUCTS_TABLE);

    // Check IDs & derived fields
    expect(productPut.Put.Item).toEqual(
      expect.objectContaining({
        id: "uuid-1234",
        title: "Zelda",
        description: "Adventure game",
        price: 59.99,
        date_created: "2025-01-01T12:34:56.000Z",
        platform: "switch",
      })
    );
    expect(stockPut.Put.Item).toEqual({ id: "uuid-1234", count: 3 });

    // SNS publish
    expect(snsSendMock).toHaveBeenCalledTimes(1);
    const publishArg = snsSendMock.mock.calls[0][0]; // PublishCommand instance
    expect(publishArg.input).toMatchObject({
      TopicArn: ENV.TOPIC_ARN,
      Subject: "New products created",
      MessageAttributes: {
        platform: { DataType: "String", StringValue: "switch" },
      },
    });

    // returns newProduct from the function
    expect(newProduct).toEqual(
      expect.objectContaining({
        id: "uuid-1234",
        title: "Zelda",
        date_created: "2025-01-01T12:34:56.000Z",
      })
    );
  });

  it("defaults stock count to 1 when payload.count is undefined", async () => {
    docSendMock.mockResolvedValueOnce({});
    snsSendMock.mockResolvedValueOnce({});
    const body = { title: "Book", description: "A book", price: 10 };
    const rec = mkRecord({ body: JSON.stringify(body) });

    await SUT.processRecord(rec);

    const transactArg = docSendMock.mock.calls[0][0];
    const stockPut = transactArg.input.TransactItems[0];
    expect(stockPut.Put.Item).toEqual({ id: "uuid-1234", count: 1 });

    // platform should be "unknown" in SNS attr if missing
    const publishArg = snsSendMock.mock.calls[0][0];
    expect(publishArg.input.MessageAttributes.platform.StringValue).toBe("unknown");
  });

  it("throws BadRequestError when required fields are missing", async () => {
    const bad = mkRecord({ body: JSON.stringify({ title: "x" }) });

    await expect(SUT.processRecord(bad)).rejects.toBeInstanceOf(BadRequestError);
    expect(docSendMock).not.toHaveBeenCalled();
    expect(snsSendMock).not.toHaveBeenCalled();
  });

  it("rethrows known domain errors as-is", async () => {
    const domainErr = new DBError("db blew up");
    docSendMock.mockRejectedValueOnce(domainErr);

    await expect(SUT.processRecord(mkRecord())).rejects.toBe(domainErr);
  });

  it("wraps unknown errors as GeneralError", async () => {
    docSendMock.mockRejectedValueOnce(new Error("weird"));
    await expect(SUT.processRecord(mkRecord())).rejects.toThrow("GeneralError");
  });
});

describe("main", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns batchItemFailures for rejected records", async () => {
    // Make first succeed, second fail
    const spy = jest.spyOn(SUT, "processRecord");
    spy
      .mockResolvedValueOnce({ newProduct: { id: "a" } } as any)
      .mockRejectedValueOnce(new Error("boom"));

    const event: SQSEvent = {
      Records: [mkRecord({ messageId: "m1" }), mkRecord({ messageId: "m2" })],
    } as any;

    const res = await SUT.main(event);
    expect(res).toEqual({
      batchItemFailures: [{ itemIdentifier: "m2" }],
    });
  });

  it("main catch: converts TransactionCanceledException name into domain error", async () => {
    const e = Object.assign(new Error("txn"), { name: "TransactionCanceledException" });
    const allSettledSpy = jest
      .spyOn(Promise, "allSettled")
      .mockRejectedValueOnce(e);

    await expect(SUT.main({ Records: [] } as any)).rejects.toBeInstanceOf(
      TransactionCanceledException
    );
    allSettledSpy.mockRestore();
  });

  it("main catch: converts ConditionalCheckFailedException name into domain error", async () => {
    const e = Object.assign(new Error("cond"), { name: "ConditionalCheckFailedException" });
    const allSettledSpy = jest
      .spyOn(Promise, "allSettled")
      .mockRejectedValueOnce(e);

    await expect(SUT.main({ Records: [] } as any)).rejects.toBeInstanceOf(
      ConditionalCheckFailedException
    );
    allSettledSpy.mockRestore();
  });

  it("main catch: rethrows known domain errors", async () => {
    const domainErr = new ProductError("bad product");
    const allSettledSpy = jest
      .spyOn(Promise, "allSettled")
      .mockRejectedValueOnce(domainErr);

    await expect(SUT.main({ Records: [] } as any)).rejects.toBe(domainErr);
    allSettledSpy.mockRestore();
  });

  it("main catch: wraps unknown errors as GeneralError", async () => {
    const allSettledSpy = jest
      .spyOn(Promise, "allSettled")
      .mockRejectedValueOnce(new Error("mystery"));

    await expect(SUT.main({ Records: [] } as any)).rejects.toThrow("GeneralError");
    allSettledSpy.mockRestore();
  });
});
