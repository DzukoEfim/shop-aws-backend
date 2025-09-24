import { mockData } from '../../products/data';
import { ProductError } from '../../utils/errors';

// for future replacement for real async call or db request
export const getProducts = async () => {
  return await Promise.resolve(mockData)
}

export async function main() {
  try {
    const products = await getProducts();

    if (!products) {
      throw new ProductError('No such products');
    }
  
    return { products };
  } catch (error) {
    console.error(error);
    if (error instanceof ProductError){
      throw error
    };
    throw new Error('GeneralError');
  }

}
