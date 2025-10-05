// infra/import-bucket.ts
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';

export interface ImportBucketProps {
  allowedOrigins: string[];
  createUploadedPrefixObject?: boolean;
}

export class ImportBucket extends Construct {
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: ImportBucketProps) {
    super(scope, id);

    const {
      allowedOrigins,
      createUploadedPrefixObject = true,
    } = props;

    this.bucket = new s3.Bucket(this, 'ImportBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      versioned: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      cors: [
        {
          allowedMethods: [s3.HttpMethods.PUT, s3.HttpMethods.GET, s3.HttpMethods.HEAD],
          allowedOrigins,
          allowedHeaders: ['*'],
          maxAge: 300,
        },
      ],
    });

    if (createUploadedPrefixObject) {
      new s3deploy.BucketDeployment(this, 'CreateUploadedPrefix', {
        destinationBucket: this.bucket,
        sources: [s3deploy.Source.data('uploaded/.keep', '.')],
      });
    }
  }
}
