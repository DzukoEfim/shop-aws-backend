// Filename: hello-lambda-stack.ts
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';

export class CartServiceLambda extends Construct {
  public readonly fn: lambdaNodejs.NodejsFunction;

  constructor(
    scope: Construct,
    id: string,
    vpc: ec2.Vpc,
    dbInstanceEndpointAddress: string,
    dbInstanceEndpointPort: string,
    securityGroups: cdk.aws_ec2.ISecurityGroup[],
    dbPassword: string
  ) {
    super(scope, id);

    const assetPath = path.join( process.cwd(), 'cartServiceNestJsApp' );

    this.fn = new lambdaNodejs.NodejsFunction(this, 'cart-service-lambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(30),
      handler: 'main.handler',
      code: lambda.Code.fromAsset(assetPath),
      vpc,
      vpcSubnets: { subnetGroupName: 'app' },
      allowPublicSubnet: false,
      securityGroups: securityGroups,
      environment: {
        DB_HOST: dbInstanceEndpointAddress,
        DB_PORT: dbInstanceEndpointPort,
        DB_USER: 'myadminuser',
        DB_NAME: 'cart_service_db',
        DB_PASSWORD: dbPassword
      }
    });
  }
}