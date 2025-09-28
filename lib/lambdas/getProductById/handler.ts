import { BadRequestError, DBError, ProductError } from '../../utils/errors';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  QueryCommand
} from "@aws-sdk/lib-dynamodb";


type GetProductByIdEventType = {
  id?: string;
}

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const STOCK_TABLE = process.env.STOCK_TABLE;
const REGION = process.env.REGION;

const ddb = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb, {
  marshallOptions: { removeUndefinedValues: true },
});

export const getProductById = async (id: string) => {
  try {
    const res:any = await docClient.send(
      new QueryCommand({
        TableName: PRODUCTS_TABLE,
        KeyConditionExpression: "id = :p",
        ExpressionAttributeValues: { ":p": id },
        Limit: 1
      })
    );

    console.log('products db finished');

    if (!res.Items.length) {
      return null;
    }

    return res.Items[0];
  } catch (error) {
    console.error(error);
    throw new DBError('Products db error');
  }
}

export const getStockById = async (id: string) => {
  try {
    console.log(`calling stock db with id: ${id}`);
    const res: any = await docClient.send(
      new QueryCommand({
        TableName: STOCK_TABLE,
        KeyConditionExpression: "id = :p",
        ExpressionAttributeValues: { ":p": id },
        Limit: 1,
      })
    );

    console.log('stock db finished');

    if (!res.Items.length) {
      return null;
    }

    return res.Items[0];
  } catch (error) {
    console.error(error);
    throw new DBError('stock db error');
  }
}

export async function main (event: GetProductByIdEventType) {
  try {
    if (!event?.id) {
      throw new BadRequestError('missing product id');
    }
  
    const [product, stock] = await Promise.all([getProductById(event.id), getStockById(event.id)]);
  
    if (!product || !stock) {
      throw new ProductError('No such product or stock');
    }
  
    return { product: { ...product, ...stock } };
  } catch (error) {
    console.error(error);
    if (error instanceof BadRequestError || error instanceof ProductError) {
      throw error
    };
    throw new Error('GeneralError');
  }
}
