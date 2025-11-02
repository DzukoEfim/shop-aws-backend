import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { ImportProductsApiGateway } from './api-gateway';
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import { ImportProductLambda, ImportFileParserLambda, BasicAuthorizer } from './lambdas'
import { ImportBucket } from './s3';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import { CatalogItemsQueue } from './sqs';
import { CatalogBatchProcessLambda } from './lambdas/catalogBatchProcess';
import * as eventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import { NotificationTopic } from './sns';
import { IdentitySource, TokenAuthorizer } from 'aws-cdk-lib/aws-apigateway';

export class ImportServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const allowOrigin = "https://d3amm0bd4nb7r3.cloudfront.net";
    // const allowOrigin = "http://localhost:3000";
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

    const productApiGateway = new ImportProductsApiGateway(this, 'import-products-api-gateway');
    const bucket = new ImportBucket(this, 'import-products-bucket', { allowedOrigins: [allowOrigin], createUploadedPrefixObject: true })
    const importProductLambda = new ImportProductLambda(this, 'import-products-lambda', { bucket: bucket.bucket })
    const catalogItemsQueue = new CatalogItemsQueue(this, 'catalog-items-queue');
    const notificationTopic = new NotificationTopic(this, 'email-notificaton-topic');

    const getImportProductsFileLambdaIntegration = new apigateway.LambdaIntegration(importProductLambda.fn, {
      proxy: false,
      requestTemplates: {
        "application/json":
          `{ "fileName": "$input.params('fileName')" }`
      },
      integrationResponses: [
        {
          statusCode: '200',
          responseParameters: corsIntegrationParams,
        },
        {
          selectionPattern: '.*(BadRequest).*',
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

    const getProductsListResource = productApiGateway.api.root.addResource("import-products");
      
    getProductsListResource.addCorsPreflight({ 
      allowOrigins: [allowOrigin],
      allowMethods: ['GET'],
    });

    const basicAuthorizer = new TokenAuthorizer(this, 'basic-authorizer', {
      handler: new BasicAuthorizer(this, 'basic-authorizer-lambda').fn,
      identitySource: IdentitySource.header('Authorization'),
      resultsCacheTtl: cdk.Duration.seconds(0)
    });

    getProductsListResource.addMethod('GET', getImportProductsFileLambdaIntegration, { 
      methodResponses,
      authorizer: basicAuthorizer,
    });

    const singleProductResource = getProductsListResource.addResource('{product_id}');
    singleProductResource.addCorsPreflight({ 
      allowOrigins: [allowOrigin],
      allowMethods: ['GET'],
    });


    const importFileParserLambda = new ImportFileParserLambda(this, 'import-file-parser-lambda', { bucket: bucket.bucket, queue: catalogItemsQueue.queue })
    
    bucket.bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(importFileParserLambda.fn),
      { prefix: 'uploaded/' }
    );

    const catalogBatchProcessLambda = new CatalogBatchProcessLambda(this, 'catalog-batch-process-lambda', { topic: notificationTopic.topic });
    catalogBatchProcessLambda.fn.addEventSource(new eventSources.SqsEventSource(catalogItemsQueue.queue, {
      batchSize: 5
    }));

  }
}
