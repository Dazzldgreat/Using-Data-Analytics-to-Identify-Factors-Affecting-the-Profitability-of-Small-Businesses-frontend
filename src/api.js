function getCookie(name) {
  const match = document.cookie.split("; ").find((item) => item.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const OUTDATED_SERVER =
  "The Django server that is running is an old version (it doesn't have this feature). " +
  "Stop it and start the backend again with: py manage.py runserver 8001";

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
    throw new ApiError("Cannot reach the server. Start the backend with: py manage.py runserver 8001", 0);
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
      if (response.status >= 500) {
        throw new ApiError("Cannot reach the backend. Start it with: py manage.py runserver 8001", response.status);
      }
      throw new ApiError(`The server returned an unexpected error (${response.status}).`, response.status);
    }
    throw new ApiError(payload.error || "Something went wrong. Please try again.", response.status);
  }
  return payload;
}
