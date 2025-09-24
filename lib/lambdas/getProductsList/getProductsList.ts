// Filename: hello-lambda-stack.ts
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';

export class GetProductsListLambda extends Construct {
  public readonly fn: lambda.Function;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'dist', 'getProductsList' );

    this.fn = new lambda.Function(this, 'get-products-list-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      handler: 'handler.main',
      code: lambda.Code.fromAsset(assetPath),
    });
  }
}