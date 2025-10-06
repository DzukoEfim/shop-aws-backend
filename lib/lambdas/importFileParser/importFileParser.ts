// Filename: hello-lambda-stack.ts
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sqs from "aws-cdk-lib/aws-sqs";

export class ImportFileParserLambda extends Construct {
  public readonly fn: lambda.Function;

  constructor(scope: Construct, id: string, props: { bucket: s3.IBucket, queue: sqs.IQueue }) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'dist', 'importFileParser' );

    this.fn = new lambda.Function(this, 'crate-product-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      handler: 'handler.main',
      code: lambda.Code.fromAsset(assetPath),
      environment: {
        REGION: 'eu-west-1',
        BUCKET_NAME: props.bucket.bucketName,
        QUEUE_URL: props.queue.queueUrl
      }
    });


    props.bucket.grantDelete(this.fn);
    props.bucket.grantPut(this.fn);
    props.bucket.grantRead(this.fn);
    props.queue.grantSendMessages(this.fn);
  }
}