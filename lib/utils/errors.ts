export class BadRequestError extends Error { constructor(msg: string){ super(`BadRequest: ${msg}`) } };
export class ProductError   extends Error { constructor(msg: string){ super(`ProductError: ${msg}`); } };
export class DBError extends Error { constructor(msg: string){ super(`DBError: ${msg}`); } };
export class TransactionCanceledException extends Error { constructor(msg: string){ super(`TransactionCanceledException: ${msg}`); } };
export class ConditionalCheckFailedException extends Error { constructor(msg: string){ super(`ConditionalCheckFailedException: ${msg}`); } };
export class ImportProductsFileError extends Error { constructor(msg: string){ super(`ImportProductsFileError: ${msg}`); } };
export class UnAuthError extends Error { constructor(msg: string){ super(`UnAuthError 401: ${msg}`); } };
export class ForbiddenAuth extends Error { constructor(msg: string){ super(`ForbiddenAuth 403: ${msg}`); } };