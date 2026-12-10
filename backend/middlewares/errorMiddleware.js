export const notFoundMiddleware = (_req, _res, next) => {
  const error = new Error('Route not found.');
  error.statusCode = 404;
  error.expose = true;
  next(error);
};

export const errorMiddleware = (error, _req, res, _next) => {
  const status = Number.isInteger(error.statusCode)
    ? error.statusCode
    : Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status >= 500) {
    console.error('[request]', {
      event: 'request_failed',
      status,
      errorType: typeof error?.name === 'string' ? error.name : 'Error',
      code: typeof error?.code === 'string' ? error.code : undefined,
    });
  }

  res.status(status).json({
    success: false,
    message: error.expose || status < 500
      ? error.message
      : 'Internal server error.',
  });
};
