import { StatusCodes } from "http-status-codes";

export default function notFound(req, res) {
  return res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}
