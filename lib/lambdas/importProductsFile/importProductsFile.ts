// Filename: hello-lambda-stack.ts
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';

export class ImportProductLambda extends Construct {
  public readonly fn: lambda.Function;

  constructor(scope: Construct, id: string, props: { bucket: s3.IBucket }) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'dist', 'importProductsFile' );

    this.fn = new lambda.Function(this, 'import-products-file-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      handler: 'handler.main',
      code: lambda.Code.fromAsset(assetPath),
      environment: {
        REGION: 'eu-west-1',
        BUCKET_NAME: props.bucket.bucketName
      }
    });

    this.fn.addToRolePolicy(new cdk.aws_iam.PolicyStatement({
      actions: ["s3:PutObject"],
      resources: [`${props.bucket.bucketArn}/uploaded/*`],
    }));
  }
}