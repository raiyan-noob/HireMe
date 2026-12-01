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

export const getUsers = async (params = {}) => {
  try {
    const authHeaders = await getAuthHeaders();
    const url = new URL(`${Base_URL}/users`);
    if (params.search) url.searchParams.append("search", params.search);
    if (params.role && params.role !== "all") url.searchParams.append("role", params.role);
    if (params.plan && params.plan !== "all") url.searchParams.append("plan", params.plan);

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
    console.error("Failed to fetch users:", error);
    throw error;
  }
};

export const updateUserRole = async (userId, role) => {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${Base_URL}/users/${userId}/role`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({ role }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update user role:", error);
    throw error;
  }
};

export const updateUser = async (userId, userData) => {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${Base_URL}/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error || `Server returned error (${response.status})`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update user:", error);
    throw error;
  }
};

export const deleteUser = async (userId) => {
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${Base_URL}/users/${userId}`, {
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
    console.error("Failed to delete user:", error);
    throw error;
  }
};

export const getUsersProById = async (userId) => {
  const res = await fetch(`${Base_URL}/users/${userId}/pro`);
  return res.json();
};

export const getUsersPremiumById = async (userId) => {
  const res = await fetch(`${Base_URL}/users/${userId}/premium`);
  return res.json();
};

export const getMyProfile = async () => {
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${Base_URL}/users/me`, {
    cache: "no-store",
    credentials: "include",
    headers: {
      ...authHeaders,
    },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || `Server returned error (${response.status})`);
  }

  return await response.json();
};

export const updateMyProfile = async (profileData) => {
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${Base_URL}/users/me`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify(profileData),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || `Server returned error (${response.status})`);
  }

  return await response.json();
};
