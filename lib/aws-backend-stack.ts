import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { ProductsApiGateway } from './api-gateway';
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { GetProductByIdLambda, GetProductsListLambda, CreateProductLambda } from './lambdas'

export class ProductsApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const allowOrigin = "https://d3amm0bd4nb7r3.cloudfront.net";
    const corsResponseParams = {
      'method.response.header.Access-Control-Allow-Origin': true,
      'method.response.header.Access-Control-Allow-Headers': true,
      'method.response.header.Access-Control-Allow-Methods': true,
    };

    const corsIntegrationParams = {
      'method.response.header.Access-Control-Allow-Origin': `'${allowOrigin}'`,
      'method.response.header.Access-Control-Allow-Headers': "'Content-Type'",
      'method.response.header.Access-Control-Allow-Methods': "'GET,OPTIONS'",
    };

    const methodResponses: apigateway.MethodResponse[] = [
      { statusCode: '200', responseModels: { 'application/json': apigateway.Model.EMPTY_MODEL }, responseParameters: corsResponseParams },
      { statusCode: '400', responseModels: { 'application/json': apigateway.Model.EMPTY_MODEL }, responseParameters: corsResponseParams },
      { statusCode: '500', responseModels: { 'application/json': apigateway.Model.EMPTY_MODEL }, responseParameters: corsResponseParams },
    ];

    const productApiGateway = new ProductsApiGateway(this, 'products-api-gateway');
    const getProductByIdLambda = new GetProductByIdLambda(this, 'get-product-by-id-lamda');
    const getProductsListLambda = new GetProductsListLambda(this, 'get-products-list-lambda');
    const createProductLambda = new CreateProductLambda(this, 'create-product-lambda');

    const getProductsListLambdaIntegration = new apigateway.LambdaIntegration(getProductsListLambda.fn, {
      integrationResponses: [
        {
          statusCode: '200',
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(GeneralError|Unhandled|Task timed out).*', // catch-all
          statusCode: '500',
          responseTemplates: { 'application/json': '{ "error": "Internal Server Error" }' },
          responseParameters: corsIntegrationParams,
        },
      ],
      proxy: false,
    });

    const getProductByIdLambdaIntegration = new apigateway.LambdaIntegration(getProductByIdLambda.fn, {
      proxy: false,
      requestTemplates: {
        "application/json":
          `{ "id": "$input.params('product_id')" }`
      },
      integrationResponses: [
        {
          statusCode: '200',
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(ProductError|BadRequest).*',
          statusCode: '400',
          responseTemplates: { 'application/json': '{ "error": "$util.escapeJavaScript($input.path(\'$.errorMessage\'))" }' },
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(GeneralError|Unhandled|Task timed out).*',
          statusCode: '500',
          responseTemplates: { 'application/json': '{ "error": "Internal Server Error" }' },
          responseParameters: corsIntegrationParams,
        },
      ],
    })

    const createProductLambdaIntegration = new apigateway.LambdaIntegration(createProductLambda.fn, {
      integrationResponses: [
        {
          statusCode: '200',
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(ProductError|BadRequest|ConditionalCheckFailedException|TransactionCanceledException).*',
          statusCode: '400',
          responseTemplates: { 'application/json': '{ "error": "$util.escapeJavaScript($input.path(\'$.errorMessage\'))" }' },
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(GeneralError|Unhandled|Task timed out).*', // catch-all
          statusCode: '500',
          responseTemplates: { 'application/json': '{ "error": "Internal Server Error" }' },
          responseParameters: corsIntegrationParams,
        },
      ],
      proxy: false,
    });

    const getProductsListResource = productApiGateway.api.root.addResource("products");
      
    getProductsListResource.addCorsPreflight({ 
      allowOrigins: [allowOrigin],
      allowMethods: ['GET'],
    });
    getProductsListResource.addMethod('GET', getProductsListLambdaIntegration, { methodResponses });

    const singleProductResource = getProductsListResource.addResource('{product_id}');
    singleProductResource.addCorsPreflight({ 
      allowOrigins: [allowOrigin],
      allowMethods: ['GET'],
    });
    singleProductResource.addMethod('GET', getProductByIdLambdaIntegration, { methodResponses });
    singleProductResource.addMethod('POST', createProductLambdaIntegration, { methodResponses });
    
  }
}
