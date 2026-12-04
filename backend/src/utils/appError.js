class AppError extends Error {
  constructor(statusCode, message, code) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (code) {
      this.code = code;
    }
  }
}

module.exports = AppError;
