import * as productModule from './handler';
import { ProductError } from '../../utils/errors';
import { Product } from '../../products/types';

const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

afterAll(() => {
  consoleErrorSpy.mockRestore();
});

jest.mock('../../products/data', () => ({
  mockData: [
    { id: 'p1', title: 'One' },
    { id: 'p2', title: 'Two' },
  ],
}));

describe('getProducts', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const { getProducts } = productModule;

  it('returns the matching product', async () => {
    const product = await getProducts();
    expect(product).toEqual([
      { id: 'p1', title: 'One' },
      { id: 'p2', title: 'Two' },
    ]);
  });
});

describe('main', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  const { main } = productModule;

  it('throws ProductError when product is not found', async () => {

    jest.spyOn(productModule, 'getProducts').mockResolvedValue(undefined as unknown as Product[]);

    await expect(main()).rejects.toBeInstanceOf(ProductError);
    await expect(main()).rejects.toThrow('No such products');
  });

  it('returns the product when found', async () => {
    const mockProduct = { id: 'p3', title: 'Three' };
    jest.spyOn(productModule, 'getProducts').mockResolvedValueOnce(mockProduct as any);

    const result = await main();
    expect(result).toEqual({ products: mockProduct });
  });

  it('maps unknown errors to GeneralError', async () => {
    jest.spyOn(productModule, 'getProducts').mockRejectedValueOnce(new Error('DB down'));

    await expect(main()).rejects.toThrowError(new Error('GeneralError'));
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});