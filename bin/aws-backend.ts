#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { ProductsApiStack } from '../lib/aws-backend-stack';
import { ImportServiceStack } from '../lib/import-service-stack';

const app = new cdk.App();
new ProductsApiStack(app, 'ProductsBackendStack', {
  env: {
    region: 'eu-west-1'
  },
});
new ImportServiceStack(app, 'ImportProductsFileStack', {
  env: {
    region: 'eu-west-1'
  },
});