function getCookie(name) {
  const match = document.cookie.split("; ").find((item) => item.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export class ApiError extends Error {
  constructor(message, status, retryable = false) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

const DEV = import.meta.env.DEV;
const UNREACHABLE = DEV
  ? "Cannot reach the backend. Start it with: py manage.py runserver 8001"
  : "The analysis server is starting up or temporarily unavailable. Please try again in a moment.";
const OUTDATED_SERVER = DEV
  ? "The Django server that is running is an old version (it doesn't have this feature). Restart it with: py manage.py runserver 8001"
  : "The analysis service could not be found. Please try again later.";

export async function api(path, { method = "GET", body, form } = {}) {
  const headers = { Accept: "application/json" };
  const options = { method, headers, credentials: "same-origin" };
  if (method !== "GET") headers["X-CSRFToken"] = getCookie("csrftoken");
  if (form) {
    options.body = form;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api/${path}`, options);
  } catch {
    throw new ApiError(UNREACHABLE, 0, true);
  }
  const isJson = (response.headers.get("content-type") || "").includes("application/json");
  let payload = {};
  if (isJson) {
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }
  }
  if (!response.ok) {
    if (!isJson) {
      if (response.status === 404) throw new ApiError(OUTDATED_SERVER, 404);
      if (response.status === 403) throw new ApiError("Your security token expired. Refresh the page and try again.", 403);
      if (response.status >= 500) throw new ApiError(UNREACHABLE, response.status, true);
      throw new ApiError(`The server returned an unexpected error (${response.status}).`, response.status);
    }
    // Django returns {"error": "text"}; hosting platforms may return {"error": {"message": "..."}}.
    const message = typeof payload.error === "string" ? payload.error : payload.error?.message || payload.message;
    if (response.status === 404 && typeof payload.error !== "string") throw new ApiError(OUTDATED_SERVER, 404);
    throw new ApiError(message || "Something went wrong. Please try again.", response.status, response.status >= 502);
  }
  return payload;
}
