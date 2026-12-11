class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const badRequest = (m) => new ApiError(400, m);
const notFound = (m = 'Not found') => new ApiError(404, m);
const conflict = (m) => new ApiError(409, m);
const forbidden = (m = 'Forbidden') => new ApiError(403, m);
module.exports = { ApiError, badRequest, notFound, conflict, forbidden };
