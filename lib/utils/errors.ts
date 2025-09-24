export class BadRequestError extends Error { constructor(msg: string){ super(`BadRequest: ${msg}`) } }
export class ProductError   extends Error { constructor(msg: string){ super(`ProductError: ${msg}`); } }
