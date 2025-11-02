import * as rds from 'aws-cdk-lib/aws-rds';
import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as cdk from 'aws-cdk-lib';
import { aws_secretsmanager } from 'aws-cdk-lib';

export class CartDB extends Construct {
  public readonly db: rds.DatabaseInstance;
  constructor(
    scope: Construct,
    id: string,
    vpc: ec2.Vpc,
    dbCredentialsSecret: aws_secretsmanager.Secret,
    rdsSG: cdk.aws_ec2.SecurityGroup[]
  ) {
    super(scope, id);

    this.db = new rds.DatabaseInstance(this, 'RDSInstance', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15_13,
      }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.BURSTABLE3, ec2.InstanceSize.MICRO),
      vpc,
      credentials: rds.Credentials.fromSecret(dbCredentialsSecret),
      vpcSubnets: {
        subnetGroupName: "db"
      },
      publiclyAccessible: false,
      securityGroups: rdsSG,
      multiAz: false,
      allocatedStorage: 20,
      maxAllocatedStorage: 30,
      allowMajorVersionUpgrade: false,
      autoMinorVersionUpgrade: true,
      backupRetention: cdk.Duration.days(7),
      deleteAutomatedBackups: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      deletionProtection: false,
      databaseName: "cart_service_db",
      port: 5432
    })
  }
}