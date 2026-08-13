export const apiService = {
  login: async (email: string, password: string):Promise<any> => {
    // Calling the BE endpoint. Assuming it's running locally at http://localhost:8080 or similar.
    // Replace with the actual URL if different.
    const res = await fetch('http://localhost:8080/api/v1/login', {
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
  }
};
