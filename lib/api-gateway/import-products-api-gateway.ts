import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { Construct } from 'constructs';

export class ImportProductsApiGateway extends Construct {
  public readonly api: apigateway.RestApi;
  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.api = new apigateway.RestApi(this, 'import-products-api', {
      restApiName: "Import Products API",
      description: "This API serves the Lambda functions to upload products file"
    });
  }
}