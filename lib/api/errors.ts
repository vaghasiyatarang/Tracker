export class ApiError extends Error {
  readonly status: number; // 0 = the server could not be reached
  readonly messages: string[]; // validation errors can contain several messages

  constructor(status: number, messages: string | string[]) {
    const list = Array.isArray(messages) ? messages : [messages];

    super(list.join(". "));

    this.name = "ApiError";
    this.status = status;
    this.messages = list;
  }
}

// Builds an ApiError from a failed response and its (already parsed) body
export function createApiError(status: number, body: unknown): ApiError {
  if (status === 429) {
    return new ApiError(
      status,
      "Too many requests. Please wait a minute and try again.",
    );
  }

  if (typeof body === "object" && body !== null && "message" in body) {
    const { message } = body as { message: unknown };

    if (typeof message === "string") {
      return new ApiError(status, message);
    }

    if (Array.isArray(message) && message.every((m) => typeof m === "string")) {
      return new ApiError(status, message as string[]);
    }
  }

  return new ApiError(
    status,
    status >= 500
      ? "Something went wrong on the server. Please try again."
      : "Request failed.",
  );
}

// Use this in components to show an error to the user
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  return error instanceof ApiError ? error.message : fallback;
}
