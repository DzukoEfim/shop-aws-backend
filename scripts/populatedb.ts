import 'dotenv/config';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { products, stock } from '../lib/mockData/mockData.ts';

const REGION = process.env.AWS_REGION || 'eu-west-1';
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE || 'products';
const STOCK_TABLE = process.env.STOCK_TABLE || 'stock';

const client = new DynamoDBClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(client);

function chunk(arr: any[], size: number) {
  const res = [];
  for (let i = 0; i < arr.length; i += size) res.push(arr.slice(i, i + size));
  return res;
}

async function batchWrite(tableName: string, items: any[]) {
  for (const group of chunk(items, 25)) {
    const params = {
      RequestItems: {
        [tableName]: group.map(Item => ({ PutRequest: { Item } }))
      }
    };
    await ddb.send(new BatchWriteCommand(params));
  }
}

async function main() {
  console.log('Seeding DynamoDB...');
  await batchWrite(PRODUCTS_TABLE, products);
  await batchWrite(STOCK_TABLE, stock);
  console.log('Done. Inserted:');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
