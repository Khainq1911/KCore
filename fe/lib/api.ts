const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const apiService = {
  login: async (email: string, password: string):Promise<any> => {
    // Calling the BE endpoint. Assuming it's running locally at http://localhost:8080 or similar.
    // Replace with the actual URL if different.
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
  }
};
