import { main } from './handler';
import { BadRequestError } from '../../utils/errors';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

jest.mock('@aws-sdk/client-s3', () => {
  const actual = jest.requireActual('@aws-sdk/client-s3');
  return {
    ...actual,
    S3Client: jest.fn().mockImplementation((...args) => ({ __mock: 'S3Client', args })),
  };
});

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

describe('importProductsFile.lambda main', () => {
  const mockedGetSignedUrl = getSignedUrl as jest.Mock;

  beforeEach(() => {
    jest.resetAllMocks();
    process.env = { REGION: 'eu-west-1', BUCKET_NAME: 'my-bucket' };
  });

  it('throws BadRequestError when fileName is missing', async () => {
    await expect(
      // @ts-expect-error testing missing field
      main({ requestId: 'req-1', fileName: undefined })
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(mockedGetSignedUrl).not.toHaveBeenCalled();
  });

  it('returns a signed URL and calls presigner with correct command + options', async () => {
    const fakeUrl = 'https://signed.example.com/abc';
    let capturedCommand: PutObjectCommand | undefined;

    mockedGetSignedUrl.mockImplementation(async (_client, command, options) => {
      capturedCommand = command as PutObjectCommand;
      expect(options).toEqual({ expiresIn: 60 });
      return fakeUrl;
    });

    const result = await main({ fileName: 'products.csv', requestId: 'req-2' });

    expect(result).toEqual({ uploadUrl: fakeUrl });

    expect(mockedGetSignedUrl).toHaveBeenCalledTimes(1);
    const [clientArg, commandArg, optsArg] = mockedGetSignedUrl.mock.calls[0];
    expect(clientArg).toMatchObject({ __mock: 'S3Client' });
    expect(commandArg).toBeInstanceOf(PutObjectCommand);
    expect(optsArg).toEqual({ expiresIn: 60 });

    expect(capturedCommand).toBeDefined();
    const input = capturedCommand!.input;
    expect(input).toMatchObject({
      Bucket: 'my-bucket',
      Key: 'uploaded/products.csv',
      ContentType: 'text/csv',
    });
  });

  it('maps unexpected errors to GeneralError', async () => {
    mockedGetSignedUrl.mockRejectedValue(new Error('network down'));

    await expect(
      main({ fileName: 'products.csv', requestId: 'req-3' })
    ).rejects.toThrowError(new Error('GeneralError'));
  });

  it('re-throws BadRequestError as-is (defensive)', async () => {
    const err = new BadRequestError('fileName is required');
    mockedGetSignedUrl.mockImplementation(async () => {
      throw err;
    });

    await expect(
      main({ fileName: 'ok.csv', requestId: 'req-4' })
    ).rejects.toBe(err);
  });
});
