import { ZodError } from 'zod';
import ApiError from '../utils/ApiError.js';

function formatZodError(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'formulário',
    message: issue.message,
  }));
}

export function validate(schema, source = 'body') {
  return function validationMiddleware(req, _res, next) {
    try {
      const parsed = schema.parse(req[source] ?? {});
      if (source === 'query') {
        req.validatedQuery = parsed;
      } else {
        req[source] = parsed;
      }
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(
          ApiError.unprocessable(
            'Verifique os campos destacados e tente novamente.',
            formatZodError(error),
          ),
        );
      }
      return next(error);
    }
  };
}
