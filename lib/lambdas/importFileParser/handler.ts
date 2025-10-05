import { S3Client, GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import type { Handler, S3Event } from "aws-lambda";
import { Readable } from "node:stream";
import * as csv from 'fast-csv';

const s3 = new S3Client({});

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

async function parseCsvFromS3(bucket: string, key: string): Promise<void> {
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) {
    console.warn(`Empty Body for s3://${bucket}/${key}`);
    return;
  }

  const bodyStream = result.Body as Readable;

  await new Promise<void>((resolve, reject) => {
    bodyStream
      .pipe(csv.parse())
      .on("data", (row: Record<string, unknown>) => {
        console.log("Parsed row:", row);
      })
      .on("end", () => {
        console.log(`File ${key} successfully processed`);
        resolve();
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
    } catch (err) {
      console.error(`Failed to process s3://${bucket}/${key}:`, err);
    }
  }
};
