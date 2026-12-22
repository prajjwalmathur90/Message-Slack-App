import { StatusCodes } from "http-status-codes";

import ValidationError from "../utils/errors/validationError.js";

// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, _req, res, _next) {
  if (err instanceof ValidationError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      err: err.explanation,
      data: {},
    });
  }

  if (err?.name === "ValidationError") {
    const errorMessages = {};
    Object.keys(err.errors || {}).forEach((key) => {
      errorMessages[key] = err.errors[key].message;
    });

    const validationError = new ValidationError(
      { error: errorMessages },
      err.message || "Validation failed",
    );

    return res.status(validationError.statusCode).json({
      success: false,
      message: validationError.message,
      err: validationError.explanation,
      data: {},
    });
  }

  if (err?.name === "MongoServerError" && err?.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || {});
    const message = duplicateFields.length
      ? `Duplicate value for field(s): ${duplicateFields.join(", ")}`
      : "Duplicate key error";

    return res.status(StatusCodes.CONFLICT).json({
      success: false,
      message,
      err: err.keyValue || err.message,
      data: {},
    });
  }

  const statusCode = err?.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  const message = err?.message || "Internal server error";

  return res.status(statusCode).json({
    success: false,
    message,
    err: err?.explanation || {},
    data: {},
  });
}
