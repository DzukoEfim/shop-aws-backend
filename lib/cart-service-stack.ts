import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { CartServiceGateway } from './api-gateway';
import { BasicAuthorizer, CartServiceLambda } from './lambdas'
import { CartDB } from './rds';
import { CartServiceSecretManager } from './secret-manager';
import { IdentitySource, TokenAuthorizer } from 'aws-cdk-lib/aws-apigateway';
import { CartServiceVPC } from './vpc';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export class CartServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const dbCredentialsSecret = new CartServiceSecretManager(this, 'cart-stack-secret-manager');
    const cartServiceVPC = new CartServiceVPC(this, 'cart-stack-vpc');

    const rdsSG = new ec2.SecurityGroup(this, 'RdsSG', {
      vpc: cartServiceVPC.vpc,
      description: 'Allow DB access from Lambda',
      allowAllOutbound: true,
    });

    const apigateway = new CartServiceGateway(this, 'cart-stack-api-gateway');
    const cartDb = new CartDB(this, 'cart-stack-db', cartServiceVPC.vpc, dbCredentialsSecret.mgr, [rdsSG]);

    const lambdaToRdsSG = new ec2.SecurityGroup(this, 'LambdaToRdsSG', {
      vpc: cartServiceVPC.vpc,
      description: 'Allow Lambda to connect to RDS',
      allowAllOutbound: true,
    });

    rdsSG.addIngressRule(lambdaToRdsSG, ec2.Port.tcp(5432), 'Allow PostgreSQL access from Lambda');

    const cartServiceLambda = new CartServiceLambda(
      this,
      'cart-stack-nestjs-lambda',
      cartServiceVPC.vpc,
      cartDb.db.dbInstanceEndpointAddress,
      '5432',
      [lambdaToRdsSG],
      cartDb.db.secret?.secretValueFromJson('password').unsafeUnwrap() ?? "",
    );

    cartDb.db.secret?.grantRead(cartServiceLambda.fn);

    const basicAuthorizer = new TokenAuthorizer(this, 'basic-cart-authorizer', {
      handler: new BasicAuthorizer(this, 'basic-cart-authorizer-lambda').fn,
      identitySource: IdentitySource.header('Authorization'),
      resultsCacheTtl: cdk.Duration.seconds(0)
    });

    const lambdaIntegration = new cdk.aws_apigateway.LambdaIntegration(cartServiceLambda.fn, {
      proxy: true,
    });

    apigateway.api.root.addMethod('ANY', lambdaIntegration, {
      authorizer: basicAuthorizer,
    })

    const proxy = apigateway.api.root.addResource('{proxy+}');
    proxy.addMethod('ANY', lambdaIntegration, {
      authorizer: basicAuthorizer,
    });

  }
}
