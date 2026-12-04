import type { ServiceError } from '../types/domain.ts';

export class ProductServiceFailure extends Error {
  readonly detail: ServiceError;
  constructor(detail: ServiceError) {
    super(detail.message);
    this.name = 'ProductServiceFailure';
    this.detail = detail;
  }
}
export function serviceError(error: unknown): ServiceError {
  return error instanceof ProductServiceFailure
    ? error.detail
    : {
        category: 'unknown',
        message: 'No pudimos completar la consulta. Puedes volver a intentarlo.',
        retryable: true,
      };
}
