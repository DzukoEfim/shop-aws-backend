import { aws_secretsmanager } from "aws-cdk-lib";
import { Construct } from 'constructs';

export class CartServiceSecretManager extends Construct {
  public readonly mgr: aws_secretsmanager.Secret;
  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.mgr = new aws_secretsmanager.Secret(this, 'CartServiceDBCreds', {
      secretName: 'CartServiceDBCreds',
      generateSecretString: {
        secretStringTemplate: JSON.stringify({
          username: 'myadminuser'
        }),
        excludePunctuation: true,
        includeSpace: false,
        generateStringKey: 'password'
      }
    })
  }
}