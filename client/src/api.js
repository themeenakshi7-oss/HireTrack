
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// Get authentication token
export function getToken() {
  return localStorage.getItem('hiretrack_token');
}

// Main API function
export async function api(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(getToken()
      ? { Authorization: `Bearer ${getToken()}` }
      : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

// Save login or registration session
export function saveSession(data) {
  localStorage.setItem('hiretrack_token', data.token);
  localStorage.setItem('hiretrack_user', JSON.stringify(data.user));
}

// Clear login session
export function clearSession() {
  localStorage.removeItem('hiretrack_token');
  localStorage.removeItem('hiretrack_user');
}

// Get logged-in user
export function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('hiretrack_user') || 'null');
  } catch {
    return null;
  }
}

// ================= PROFILE APIs =================

// Fetch profile information
export function getProfile() {
  return api('/profile');
}

// Update profile information
export function updateProfile(profileData) {
  return api('/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData)
  });
}

// Change account password
export function changePassword(passwordData) {
  return api('/profile/password', {
    method: 'PUT',
    body: JSON.stringify(passwordData)
  });
}

// ================= END PROFILE APIs =================
