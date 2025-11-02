import { ProductError, DBError, TransactionCanceledException, ConditionalCheckFailedException, BadRequestError } from '../../utils/errors';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from 'node:crypto';

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const STOCK_TABLE = process.env.STOCK_TABLE;
const REGION = process.env.REGION;

const ddb = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb, {
  marshallOptions: { removeUndefinedValues: true },
});

type CreateProductInput = {
  title: string;
  price: number;
  description: string;
  requestId?: string;
};

export async function main(event: CreateProductInput) {
  console.log(`requestId - ${event?.requestId}, createProduct was called with: event - ${JSON.stringify(event)}`);
  try {
    if (!event?.title || !event?.description || !event?.price) {
      throw new BadRequestError('Following fields are required: title, descriptiom, price');
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const newProduct = { ...event, date_created: now, id};
    const newStock = { count: 1, id };

    await docClient.send(new TransactWriteCommand({
      ClientRequestToken: event.requestId ?? randomUUID(),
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

    return { product: { ...newProduct, ...newStock } };
  } catch (error) {
    console.error(error);
    if (error?.name === "TransactionCanceledException") {
      throw new TransactionCanceledException('Transaction declined')
    }

    if (error?.name === "ConditionalCheckFailedException") {
      throw new ConditionalCheckFailedException('Item already exists')
    }

    if (error instanceof ProductError || error instanceof DBError || error instanceof BadRequestError){
      throw error
    };

    throw new Error('GeneralError');
  }

}
