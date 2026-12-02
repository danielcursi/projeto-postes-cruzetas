export class ApiError extends Error {
  constructor(status, message, code = 'REQUEST_ERROR', details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }

  static badRequest(message, details, code = 'VALIDATION_ERROR') {
    return new ApiError(400, message, code, details);
  }

  static unauthorized(message = 'Sessão inválida ou expirada.') {
    return new ApiError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(
    message = 'Você não tem permissão para realizar esta ação.',
    code = 'FORBIDDEN',
  ) {
    return new ApiError(403, message, code);
  }

  static notFound(message = 'Registro não encontrado.') {
    return new ApiError(404, message, 'NOT_FOUND');
  }

  static conflict(message, details, code = 'CONFLICT') {
    return new ApiError(409, message, code, details);
  }

  static unprocessable(message, details) {
    return new ApiError(422, message, 'VALIDATION_ERROR', details);
  }

  static serviceUnavailable(message = 'Serviço temporariamente indisponível.') {
    return new ApiError(503, message, 'SERVICE_UNAVAILABLE');
  }
}

export default ApiError;
