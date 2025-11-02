import { S3Client, GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import type { Handler, S3Event } from "aws-lambda";
import { Readable } from "node:stream";
import * as csv from 'fast-csv';
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { ImportProductsFileError } from "../../utils/errors";

const sqs = new SQSClient({});
const s3 = new S3Client({});

const QUEUE_URL = process.env.QUEUE_URL!;
if (!QUEUE_URL) {
  console.warn("Environment variable QUEUE_URL is not set; SQS messages will not be sent.");
}

type CsvRow = Record<string, unknown>;

type ProductMessage = {
  title: string;
  description: string;
  platform?: string;
  price: number;
  count: number;
};

function toParsedKey(key: string): string {
  const prefix = "uploaded/";
  if (key.startsWith(prefix)) return `parsed/${key.slice(prefix.length)}`;
  return `parsed/${key}`;
}

async function moveObjectWithinBucket(bucket: string, srcKey: string): Promise<string> {
  const dstKey = toParsedKey(srcKey);
  const copySource = encodeURI(`${bucket}/${srcKey}`);

  await s3.send(
    new CopyObjectCommand({
      Bucket: bucket,
      Key: dstKey,
      CopySource: copySource,
    })
  );

  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: srcKey,
    })
  );

  return dstKey;
}

function toProductMessage(row: CsvRow): ProductMessage {
  const norm = (v: unknown) => (typeof v === "string" ? v.trim() : v);

  const title = norm(row["title"]) as string;
  const description = norm(row["description"]) as string;
  const priceRaw = norm(row["price"]);
  const countRaw = norm(row["count"]);
  const platform = norm(row["platform"]) as string;

  const price = typeof priceRaw === "number" ? priceRaw : Number(String(priceRaw).replace(",", "."));
  const count = typeof countRaw === "number" ? countRaw : Number(String(countRaw));

  return { title, description, price, count, platform };
}

async function sendToSqs(message: ProductMessage): Promise<void> {
  if (!QUEUE_URL) return;
  await sqs.send(
    new SendMessageCommand({
      QueueUrl: QUEUE_URL,
      MessageBody: JSON.stringify(message),
    })
  );
}

async function parseCsvFromS3(bucket: string, key: string): Promise<void> {
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) {
    throw new ImportProductsFileError(`Empty Body for s3://${bucket}/${key}`);
  }

  const sendPromises: Promise<unknown>[] = [];

  const bodyStream = result.Body as Readable;

  await new Promise<void>((resolve, reject) => {
    bodyStream
      .pipe(
        csv.parse<CsvRow, CsvRow>({
          headers: true,
          ignoreEmpty: true,
          trim: true,
        })
      )
      .on("data", (row: Record<string, unknown>) => {
        const msg = toProductMessage(row);
        sendPromises.push(
          sendToSqs(msg).catch((err) => {
            console.error("Failed to send SQS message for row:", msg, err);
          })
        );
      })
      .on("end", async () => {
        try {
          await Promise.all(sendPromises);
          resolve();
        } catch (e) {
          reject(e);
        }
      })
      .on("error", (err: Error) => {
        console.error("Stream error:", err);
        reject(err);
      });
  });

  const newKey = await moveObjectWithinBucket(bucket, key);
  console.log(`Moved s3://${bucket}/${key} -> s3://${bucket}/${newKey}`);
}

export const main: Handler<S3Event, void> = async (event) => {
  console.log("S3 event received:", JSON.stringify(event, null, 2));

  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const keyRaw = record?.s3?.object?.key;
    if (!bucket || !keyRaw) {
      console.warn("Record missing bucket or key, skipping:", record);
      continue;
    }

    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    console.log(`Processing s3://${bucket}/${key}`);

    try {
      await parseCsvFromS3(bucket, key);
    } catch (error) {
      console.error(error);
      if (error instanceof ImportProductsFileError){
        throw error
      };
      throw new Error('GeneralError');
    }
  }
};
