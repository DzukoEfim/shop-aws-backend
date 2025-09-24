import { mockData } from '../../products/data';
import { BadRequestError, ProductError } from '../../utils/errors';

type GetProductByIdEventType = {
  id?: string;
}

// for future replacement for real async call or db request
export const getProductById = async (id: string) => {
  const product = mockData.find(p => p.id === id);
  return await Promise.resolve(product)
}

export async function main (event: GetProductByIdEventType) {
  try {
    if (!event?.id) {
      throw new BadRequestError('missing product id');
    }
  
    const product = await getProductById(event.id);
  
    if (!product) {
      throw new ProductError('No such product');
    }
  
    return { product };
  } catch (error) {
    console.error(error);
    if (error instanceof BadRequestError || error instanceof ProductError) {
      throw error
    };
    throw new Error('GeneralError');
  }
}
