export const API_BASE_URL = '/api';

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  return fetch(url, {
    ...options,
    headers,
  });
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = localStorage.getItem('hr-auth-storage');
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.state?.token || null;
    }
  } catch (error) {
    console.error('Error getting token:', error);
  }
  return null;
}

export async function handleApiError(response: Response): Promise<never> {
  const data = await response.json().catch(() => ({ error: 'An error occurred' }));
  throw new Error(data.error || `HTTP ${response.status}: ${response.statusText}`);
}
