import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { Construct } from 'constructs';

export class ProductsApiGateway extends Construct {
  public readonly api: apigateway.RestApi;
  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.api = new apigateway.RestApi(this, "get-products-api", {
      restApiName: "Get Procucts Api",
      description: "This API serves the Lambda functions."
    });
  }
}