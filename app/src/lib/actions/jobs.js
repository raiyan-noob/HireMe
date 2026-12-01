import { authClient } from "@/lib/auth-client";

const Base_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

const getBackendBaseUrl = () => {
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1" &&
    Base_URL.includes("localhost")
  ) {
    throw new Error(
      "Backend URL is still pointing to localhost. Set NEXT_PUBLIC_BACKEND_URL in Vercel Environment Variables and redeploy the client."
    );
  }
  return Base_URL;
};

const getAuthHeaders = async () => {
  try {
    if (typeof window !== "undefined") {
      const sessionRes = await authClient.getSession();
      const token = sessionRes?.data?.session?.token;
      if (token) {
        return { Authorization: `Bearer ${token}` };
      }
    }
  } catch (err) {
    console.warn("Failed to retrieve session token:", err);
  }
  return {};
};

export const createJob = async (jobData) => {
  const baseUrl = getBackendBaseUrl();
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify(jobData),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || `Server returned error (${response.status})`);
  }

  return await response.json();
};

export const getEmployerJobs = async (email) => {
  const authHeaders = await getAuthHeaders();
  const url = email
    ? `${Base_URL}/jobs?email=${encodeURIComponent(email)}`
    : `${Base_URL}/jobs`;

  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      ...authHeaders,
    },
  });

  if (!response.ok) {
    throw new Error(`Server returned error (${response.status})`);
  }

  return await response.json();
};

export const deleteJob = async (jobId) => {
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${Base_URL}/jobs/${jobId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || `Server returned error (${response.status})`);
  }

  return await response.json();
};

export const updateJob = async (jobId, jobData) => {
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${Base_URL}/jobs/${jobId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify(jobData),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || `Server returned error (${response.status})`);
  }

  return await response.json();
};

export const getJobs = async (query = "") => {
  const authHeaders = await getAuthHeaders();
  const url = new URL(`${Base_URL}/jobs`);
  if (query) {
    url.search = query;
  }
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      ...authHeaders,
    },
  });

  if (!response.ok) {
    throw new Error(`Server returned error (${response.status})`);
  }

  return await response.json();
};
