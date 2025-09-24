import * as productModule from './handler';
import { BadRequestError, ProductError } from '../../utils/errors';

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

describe('getProductById', () => {
  beforeAll(() => {

  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const { getProductById } = productModule;

  it('returns the matching product', async () => {
    const product = await getProductById('p2');
    expect(product).toEqual({ id: 'p2', title: 'Two' });
  });

  it('returns undefined when product is not found', async () => {
    const product = await getProductById('nope');
    expect(product).toBeUndefined();
  });
});

describe('main', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const { main } = productModule;

  it('throws BadRequestError when id is missing', async () => {
    await expect(main({})).rejects.toBeInstanceOf(BadRequestError);
    await expect(main({})).rejects.toThrow('missing product id');
  });

  it('throws ProductError when product is not found', async () => {
    jest.spyOn(productModule, 'getProductById').mockResolvedValueOnce(undefined);

    await expect(main({ id: 'missing' })).rejects.toBeInstanceOf(ProductError);
    await expect(main({ id: 'missing' })).rejects.toThrow('No such product');
  });

  it('returns the product when found', async () => {
    const mockProduct = { id: 'p3', title: 'Three' };
    jest.spyOn(productModule, 'getProductById').mockResolvedValueOnce(mockProduct as any);

    const result = await main({ id: 'p3' });
    expect(result).toEqual({ product: mockProduct });
  });

  it('maps unknown errors to GeneralError', async () => {
    jest.spyOn(productModule, 'getProductById').mockRejectedValueOnce(new Error('DB down'));

    await expect(main({ id: 'pX' })).rejects.toThrowError(new Error('GeneralError'));
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});