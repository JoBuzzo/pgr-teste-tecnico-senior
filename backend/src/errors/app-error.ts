export class AppError extends Error {
  public readonly statusCode: number;
  public readonly extra?: Record<string, unknown>;

  constructor(statusCode: number, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.extra = extra;
  }

  static badRequest(message: string, extra?: Record<string, unknown>): AppError {
    return new AppError(400, message, extra);
  }

  static notFound(message: string, extra?: Record<string, unknown>): AppError {
    return new AppError(404, message, extra);
  }
}
