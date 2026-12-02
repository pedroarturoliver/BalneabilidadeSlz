export class AppError extends Error {
  constructor(message, statusCode = 400, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static notFound(message = 'Recurso não encontrado') {
    return new AppError(message, 404);
  }

  static unauthorized(message = 'Não autorizado') {
    return new AppError(message, 401);
  }
}
