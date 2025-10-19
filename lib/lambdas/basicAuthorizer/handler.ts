import { APIGatewayAuthorizerResult, APIGatewayRequestAuthorizerEvent, APIGatewayTokenAuthorizerEvent } from 'aws-lambda';

function buildPolicy(
  principalId: string,
  effect: 'Allow' | 'Deny',
  resource: string,
  context?: Record<string, string | number | boolean>
): APIGatewayAuthorizerResult {
  return {
    principalId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [
        {
          Action: 'execute-api:Invoke',
          Effect: effect,
          Resource: resource,
        },
      ],
    },
    context,
  };
}


export const handler = async (
  event: APIGatewayTokenAuthorizerEvent
) => {
  try {
    const authorizationHeader =
      event.authorizationToken;
    console.log("----custom log: authorizationHeader: ", authorizationHeader);
    if (!authorizationHeader) {
      throw new Error('Unauthorized');
    }
  
    const [authType, encodedCreds] = authorizationHeader.split(' ');
    if (authType !== 'Basic' || !encodedCreds) {
      throw new Error('Unauthorized');
    }
    console.log("----custom log: [authType, encodedCreds]: ", [authType, encodedCreds]);
    const decodedCreds = Buffer.from(encodedCreds, 'base64').toString('utf-8');
    console.log("----custom log: decodedCreds: ", decodedCreds);
    const [login, password] = decodedCreds.split(':');
    console.log("----custom log: [login, password]: ", [login, password]);
    const expectedPassword = process.env[login];
    console.log("----custom log: expectedPassword: ", expectedPassword);
    if (!expectedPassword || expectedPassword !== password) {
      return buildPolicy(login || 'anonymous', 'Deny', event.methodArn);
    }
  
    return buildPolicy(login, 'Allow', event.methodArn, { login });
  } catch (error) {
    throw new Error('Unauthorized');
  }

};
