import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { Construct } from 'constructs';

const allowOrigin = "https://d3amm0bd4nb7r3.cloudfront.net";

export class CartServiceGateway extends Construct {
  public readonly api: apigateway.RestApi;
  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.api = new apigateway.RestApi(this, 'cart-serivce-api-gateway', {
      restApiName: "Cart API",
      description: "This API serves the Lambda functionsmanipulate cart",
      defaultCorsPreflightOptions: {
        allowOrigins: [allowOrigin],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: apigateway.Cors.DEFAULT_HEADERS,
        exposeHeaders: ['Authorization'],
        allowCredentials: false,
        statusCode: 204,
      }
    });
  }
}