const API_URL = "http://127.0.0.1:8000";

export async function api(path, options = {}, token = null) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const error = new Error(data?.detail || "Falha na requisicao.");
    error.status = response.status;
    error.detail = data?.detail || "";
    throw error;
  }

  return data;
}
