import { ProductError, DBError } from '../../utils/errors';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const STOCK_TABLE = process.env.STOCK_TABLE;
const REGION = process.env.REGION;

const ddb = new DynamoDBClient({ region: REGION });
const docClient = DynamoDBDocumentClient.from(ddb, {
  marshallOptions: { removeUndefinedValues: true },
});

export const getProducts = async () => {
  try {
    const items: any[] = [];
    let ExclusiveStartKey: Record<string, any> | undefined = undefined;
    console.log('calling products db');
    do {
      const res:any = await docClient.send(
        new ScanCommand({
          TableName: PRODUCTS_TABLE,
          ExclusiveStartKey,
        })
      );
      if (res.Items?.length) items.push(...res.Items);
      ExclusiveStartKey = res.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    console.log('products db finished');
    return items;
  } catch (error) {
    console.error(error);
    throw new DBError('Products db error');
  }
}

export const getStock = async () => {
  try {
    console.log('calling stock db');
    const items: any[] = [];
    let ExclusiveStartKey: Record<string, any> | undefined = undefined;
    
    do {
      const res:any = await docClient.send(
        new ScanCommand({
          TableName: STOCK_TABLE,
          ExclusiveStartKey,
        })
      );
      if (res.Items?.length) items.push(...res.Items);
      ExclusiveStartKey = res.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    console.log('stock db finished');
    return items;
  } catch (error) {
    console.error(error);
    throw new DBError('stock db error');
  }
}

export async function main() {
  console.log('getProductsList was called');
  try {
    const [products, stocks] = await Promise.all([getProducts(), getStock()]);

    if (!products || !stocks) {
      throw new ProductError('No products or stocks');
    }
    const productsWithStock = products.map(item => ({ ...item, count: stocks.find(stock => stock.id === item.id).count }))
    console.log('getProductsList finished');
    return { products: productsWithStock };
  } catch (error) {
    console.error(error);
    if (error instanceof ProductError || error instanceof DBError){
      throw error
    };
    throw new Error('GeneralError');
  }

}
