import { ProductError, DBError, TransactionCanceledException, ConditionalCheckFailedException, BadRequestError } from '../../utils/errors';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from 'node:crypto';
import { SQSEvent, SQSRecord } from "aws-lambda";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const STOCK_TABLE = process.env.STOCK_TABLE;
const REGION = process.env.REGION;

const ddb = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb, {
  marshallOptions: { removeUndefinedValues: true },
});

const sns = new SNSClient({});
const TOPIC_ARN = process.env.TOPIC_ARN!;

export const processRecord =  async (record: SQSRecord) => {

  try {
    const payload = JSON.parse(record.body) as { title: string; description: string; price: number, count: number, platform?: string };

    if (!payload?.title || !payload?.description || !payload?.price) {
      throw new BadRequestError('Following fields are required: title, descriptiom, price');
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const newProduct = { ...payload, date_created: now, id};
    const newStock = { count: payload.count ?? 1, id };

    await docClient.send(new TransactWriteCommand({
      ClientRequestToken: randomUUID(),
      TransactItems: [
        {
          Put: {
            TableName: STOCK_TABLE,
            Item: newStock,
            ConditionExpression: "attribute_not_exists(id)",
          }
        },
        {
          Put: {
            TableName: PRODUCTS_TABLE,
            Item: newProduct,
            ConditionExpression: "attribute_not_exists(id)",
          }
        },
      ],
    }));

    await sns.send(
      new PublishCommand({
        TopicArn: TOPIC_ARN,
        Subject: `New products created`,
        MessageAttributes: {
          platform: { DataType: "String", StringValue: newProduct.platform ?? "unknown" },
        },
        Message: JSON.stringify({
          event: "PRODUCTS_CREATED",
          result: newProduct,
          timestamp: new Date().toISOString(),
        }, null, 2),
      })
    );

    return { newProduct };

  } catch (error) {
    console.error(error);

    if (error instanceof ProductError || error instanceof DBError || error instanceof BadRequestError){
      throw error
    };

    throw new Error('GeneralError');
  }

}

export async function main(event: SQSEvent) {
  console.log(`catalogBatchProcess was called with: event - ${JSON.stringify(event.Records)}`);

  try {
    const results = await Promise.allSettled(
      event.Records.map(async (r) => processRecord(r))
    );

    const failures = results
      .map((res, i) => ({ res, rec: event.Records[i] }))
      .filter(({ res }) => res.status === 'rejected')
      .map(({ rec }) => ({ itemIdentifier: rec.messageId }));

    return { batchItemFailures: failures };
  } catch (error) {
    console.error(error);
    if ((error as { name?: string })?.name === "TransactionCanceledException") {
      throw new TransactionCanceledException('Transaction declined')
    }

    if ((error as { name?: string })?.name === "ConditionalCheckFailedException") {
      throw new ConditionalCheckFailedException('Item already exists')
    }

    if (error instanceof ProductError || error instanceof DBError || error instanceof BadRequestError){
      throw error
    };

    throw new Error('GeneralError');
  }

}
