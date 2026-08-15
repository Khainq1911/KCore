const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const apiService = {
  login: async (email: string, password: string):Promise<any> => {
    const res = await fetch(`${BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      throw new Error('Invalid credentials');
    }

    return res.json();
  },

  getPermissions: async (authToken: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Unauthorized or failed to fetch permissions');
    }

    return res.json();
  },

  getAllPermissions: async (authToken: string, page: number = 1, limit: number = 10, search: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search })
    });
    
    const res = await fetch(`${BASE_URL}/permissions?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch all permissions');
    }

    return res.json();
  }
};
