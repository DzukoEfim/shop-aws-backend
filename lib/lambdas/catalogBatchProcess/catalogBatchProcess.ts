import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';
import * as sns from 'aws-cdk-lib/aws-sns';

export class CatalogBatchProcessLambda extends Construct {
  public readonly fn: lambda.Function;

  constructor(scope: Construct, id: string, props: { topic: sns.Topic }) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'dist', 'catalogBatchProcess' );

    this.fn = new lambda.Function(this, 'catalog-batch-process-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      handler: 'handler.main',
      code: lambda.Code.fromAsset(assetPath),
      environment: {
        PRODUCTS_TABLE: 'products',
        STOCK_TABLE: 'stock',
        REGION: 'eu-west-1',
        TOPIC_ARN: props.topic.topicArn
      }
    });

    this.fn.addToRolePolicy(new cdk.aws_iam.PolicyStatement({
      actions: [
        'dynamodb:TransactWriteItems',
        'dynamodb:PutItem',
      ],
      resources: [
        `arn:aws:dynamodb:eu-west-1:${cdk.Aws.ACCOUNT_ID}:table/products`,
        `arn:aws:dynamodb:eu-west-1:${cdk.Aws.ACCOUNT_ID}:table/stock`
      ],
    }));

    props.topic.grantPublish(this.fn);
  }
}