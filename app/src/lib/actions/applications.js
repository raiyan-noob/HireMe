import { authClient } from "@/lib/auth-client";

const Base_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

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

export const applyForJob = async (applicationData) => {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${Base_URL}/applications`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(applicationData),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to submit application:", error);
    throw error;
  }
};

export const getApplications = async (email = "") => {
  try {
    const authHeaders = await getAuthHeaders();
    const url = email
      ? `${Base_URL}/applications/my?email=${encodeURIComponent(email)}`
      : `${Base_URL}/applications/my`;

    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch applications:", error);
    throw error;
  }
};

export const getApplicationsCount = async (email = "", jobId = "") => {
  try {
    const authHeaders = await getAuthHeaders();
    const url = new URL(`${Base_URL}/applications/count`);
    if (email) url.searchParams.append("email", email);
    if (jobId) url.searchParams.append("jobId", jobId);

    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch applications count:", error);
    throw error;
  }
};

export const getEmployerApplications = async (employerEmail, jobId = "") => {
  try {
    const authHeaders = await getAuthHeaders();
    const url = new URL(`${Base_URL}/applications`);
    if (employerEmail) url.searchParams.append("employerEmail", employerEmail);
    if (jobId) url.searchParams.append("jobId", jobId);

    const response = await fetch(url.toString(), {
      cache: "no-store",
      headers: {
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch employer applications:", error);
    throw error;
  }
};

export const updateApplicationStatus = async (applicationId, status, employerNote = undefined) => {
  try {
    const authHeaders = await getAuthHeaders();
    const body = {};
    if (status !== undefined) body.status = status;
    if (employerNote !== undefined) body.employerNote = employerNote;

    const response = await fetch(`${Base_URL}/applications/${applicationId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update application status:", error);
    throw error;
  }
};

export const withdrawApplication = async (applicationId) => {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${Base_URL}/applications/${applicationId}`, {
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
  } catch (error) {
    console.error("Failed to withdraw application:", error);
    throw error;
  }
};
