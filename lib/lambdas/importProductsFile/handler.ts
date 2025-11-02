import { BadRequestError } from '../../utils/errors';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';


type ImportProductsFileInput = {
  fileName: string;
  requestId?: string;
};

const s3 = new S3Client({ region: process.env.REGION });

export async function main(event: ImportProductsFileInput) {
  console.log(`requestId - ${event?.requestId}, importProductsFile was called with: event - ${JSON.stringify(event)}`);
  try {
    if (!event.fileName) {
      throw new BadRequestError('fileName is required');
    }

    const command = new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: `uploaded/${event.fileName}`,
      ContentType: "text/csv",
    });

    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 60 });
    console.log(`signedUrl generated - ${signedUrl}`)
    return { uploadUrl: signedUrl };
  } catch (error) {
    console.error(error);
    if (error instanceof BadRequestError){
      throw error
    };
    throw new Error('GeneralError');
  }

}
