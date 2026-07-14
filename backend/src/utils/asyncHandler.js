/**
 * Express 4 does not catch rejected promises thrown from async handlers, which
 * makes the request hang forever. Wrapping the handler forwards the rejection
 * to the central error middleware instead.
 */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
