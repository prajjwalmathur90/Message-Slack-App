import { StatusCodes } from "http-status-codes";

class ValidationError extends Error {
  constructor(errorDetails, message) {
    super(message);
    this.name = "ValidationError";
    const explanation = [];
    const errors = errorDetails?.error || errorDetails?.errors || {};

    Object.keys(errors).forEach((key) => {
      explanation.push(errors[key]);
    });

    this.explanation = explanation;
    this.message = message;
    this.statusCode = StatusCodes.BAD_REQUEST;
  }
}

export default ValidationError;
