import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';
import 'dotenv/config';

export class BasicAuthorizer extends Construct {
  public readonly fn: lambda.Function;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'dist', 'basicAuthorizer' );

    const environment: Record<any, any> = {}

    for (const [key, value] of Object.entries(process.env)) {
      if (key.startsWith('CUSTOM_LOGIN_')) {
        environment[key.split('CUSTOM_LOGIN_')[1]] = value;
      }
    }

    console.log(environment);

    this.fn = new lambda.Function(this, 'basic-authorizer-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      handler: 'handler.handler',
      code: lambda.Code.fromAsset(assetPath),
      environment
    });
  }
}