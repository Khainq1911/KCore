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
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Đăng nhập thất bại');
    }

    return res.json();
  },

  register: async (name: string, email: string, password: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Đăng ký thất bại');
    }
    return res.json();
  },

  googleLogin: async (idToken: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/google-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: idToken }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Đăng nhập Google thất bại');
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

  changePassword: async (authToken: string, data: { current_password: string; new_password: string }): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/me/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || errorData.message || 'Không thể đổi mật khẩu');
    }
    return res.json();
  },

  getAllPermissions: async (authToken: string, page: number = 1, limit: number = 10, search: string = '', status: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(status && { status })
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
  },

  syncPermissions: async (authToken: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/permissions/sync`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to sync permissions');
    }

    return res.json();
  },

  getAllUsers: async (authToken: string, page: number = 1, limit: number = 10, name: string = '', email: string = '', phone: string = '', status: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(name && { name }),
      ...(email && { email }),
      ...(phone && { phone }),
      ...(status && { status })
    });
    
    const res = await fetch(`${BASE_URL}/users?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch all users');
    }

    return res.json();
  },

  createUser: async (authToken: string, userData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(userData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to create user');
    }
    return res.json();
  },

  updateUser: async (authToken: string, id: string, userData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(userData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update user');
    }
    return res.json();
  },

  deleteUser: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete user');
    }
    return res.json();
  },

  getUserRoles: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/${id}/roles`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to fetch user roles');
    }
    return res.json();
  },

  assignUserRoles: async (authToken: string, id: string, roleIds: string[]): Promise<any> => {
    const res = await fetch(`${BASE_URL}/users/${id}/roles`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ role_ids: roleIds })
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to assign user roles');
    }
    return res.json();
  },

  getAllRoles: async (authToken: string, page: number = 1, limit: number = 10, name: string = '', status: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(name && { name }),
      ...(status && { status })
    });
    
    const res = await fetch(`${BASE_URL}/roles?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch all roles');
    }

    return res.json();
  },

  createRole: async (authToken: string, roleData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/roles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(roleData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to create role');
    }
    return res.json();
  },

  updateRole: async (authToken: string, id: string, roleData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/roles/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(roleData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update role');
    }
    return res.json();
  },

  deleteRole: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/roles/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete role');
    }
    return res.json();
  },

  getAllGroups: async (authToken: string, page: number = 1, limit: number = 10, name: string = '', status: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(name && { name }),
      ...(status && { status })
    });
    
    const res = await fetch(`${BASE_URL}/groups?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch all groups');
    }

    return res.json();
  },

  createGroup: async (authToken: string, groupData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/groups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(groupData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to create group');
    }
    return res.json();
  },

  updateGroup: async (authToken: string, id: string, groupData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/groups/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(groupData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update group');
    }
    return res.json();
  },

  getGroupById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/groups/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to fetch group details');
    }
    return res.json();
  },

  depositGroup: async (authToken: string, id: string, data: { account_id: string; amount: number; note?: string; date?: string }): Promise<any> => {
    const res = await fetch(`${BASE_URL}/groups/${id}/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to deposit into group');
    }
    return res.json();
  },

  deleteGroup: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/groups/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete group');
    }
    return res.json();
  },

  getGroupMembers: async (authToken: string, groupId: string, page: number = 1, limit: number = 10): Promise<any> => {
    const searchParams = new URLSearchParams({
      group_id: groupId,
      page: page.toString(),
      limit: limit.toString(),
    });
    
    const res = await fetch(`${BASE_URL}/group-members?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch group members');
    }

    return res.json();
  },

  deleteGroupMember: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/group-members/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete group member');
    }
    return res.json();
  },

  updateGroupMember: async (authToken: string, id: string, data: { role?: string, status?: string }): Promise<any> => {
    const res = await fetch(`${BASE_URL}/group-members/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update group member');
    }
    return res.json();
  },

  getMyGroupInvitations: async (authToken: string, page: number = 1, limit: number = 10, status: string = '', groupName: string = ''): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(status && { status }),
      ...(groupName && { group_name: groupName }),
    });
    
    const res = await fetch(`${BASE_URL}/group-invitations/me?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch my group invitations');
    }

    return res.json();
  },

  getGroupInvitations: async (authToken: string, params: { group_id?: string, invited_user_id?: string, status?: string }, page: number = 1, limit: number = 10): Promise<any> => {
    const searchParams = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(params.group_id && { group_id: params.group_id }),
      ...(params.invited_user_id && { invited_user_id: params.invited_user_id }),
      ...(params.status && { status: params.status }),
    });
    
    const res = await fetch(`${BASE_URL}/group-invitations?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to fetch group invitations');
    }

    return res.json();
  },

  updateGroupInvitationStatus: async (authToken: string, id: string, status: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/group-invitations/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update invitation status');
    }
    return res.json();
  },

  createGroupInvitation: async (authToken: string, invitationData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/group-invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(invitationData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to create group invitation');
    }
    return res.json();
  },

  deleteGroupInvitation: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/group-invitations/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to delete group invitation');
    }
    return res.json();
  },

  getAllCategories: async (authToken: string, params: { group_id?: string, user_id?: string, owner_type?: string, status?: string, search?: string, page?: number, limit?: number } = {}): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.group_id) searchParams.append('group_id', params.group_id);
    if (params.user_id) searchParams.append('user_id', params.user_id);
    if (params.owner_type) searchParams.append('owner_type', params.owner_type);
    if (params.status) searchParams.append('status', params.status);
    if (params.search) searchParams.append('search', params.search);

    const res = await fetch(`${BASE_URL}/categories?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch categories');
    }

    return res.json();
  },

  getCategoryById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch category');
    }

    return res.json();
  },

  createCategory: async (authToken: string, categoryData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(categoryData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create category');
    }

    return res.json();
  },

  updateCategory: async (authToken: string, id: string, categoryData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(categoryData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update category');
    }

    return res.json();
  },

  deleteCategory: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete category');
    }

    return res.json();
  },

  getAllTransactions: async (authToken: string, params: { group_id?: string, user_id?: string, category_id?: string, owner_type?: string, type?: string, status?: string, search?: string, page?: number, limit?: number } = {}): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.group_id) searchParams.append('group_id', params.group_id);
    if (params.user_id) searchParams.append('user_id', params.user_id);
    if (params.category_id) searchParams.append('category_id', params.category_id);
    if (params.owner_type) searchParams.append('owner_type', params.owner_type);
    if (params.type) searchParams.append('type', params.type);
    if (params.status) searchParams.append('status', params.status);
    if (params.search) searchParams.append('search', params.search);

    const res = await fetch(`${BASE_URL}/transactions?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch transactions');
    }

    return res.json();
  },

  getTransactionById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/transactions/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch transaction');
    }

    return res.json();
  },

  uploadImage: async (authToken: string, file: File, folder = 'transactions'): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    const res = await fetch(`${BASE_URL}/uploads`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: formData,
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to upload image');
    }
    const body = await res.json();
    return body.data?.file || body.data || body.file || body;
  },

  extractReceipt: async (authToken: string, file: File): Promise<{ name: string; total_price: number }> => {
    const formData = new FormData();
    formData.append('receipt', file);
    const res = await fetch(`${BASE_URL}/receipts/extract`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: formData,
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to extract receipt');
    }
    const body = await res.json();
    return body.data?.data || body.data || body;
  },

  deleteUploadedFile: async (authToken: string, objectName: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/uploads`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
      body: JSON.stringify({ object_name: objectName }),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete uploaded image');
    }
    return res.json();
  },

  getPresignedUrl: async (authToken: string, objectName: string, expiry?: number): Promise<any> => {
    const searchParams = new URLSearchParams({ object_name: objectName });
    if (expiry) searchParams.append('expiry', expiry.toString());
    const res = await fetch(`${BASE_URL}/uploads/presign?${searchParams.toString()}`, {
      headers: { 'Authorization': `Bearer ${authToken}` },
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to get presigned URL');
    }
    const body = await res.json();
    return body.data || body;
  },

  createTransaction: async (authToken: string, transactionData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(transactionData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create transaction');
    }

    return res.json();
  },

  updateTransaction: async (authToken: string, id: string, transactionData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/transactions/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(transactionData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update transaction');
    }

    return res.json();
  },

  deleteTransaction: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/transactions/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete transaction');
    }

    return res.json();
  },

  getAllBudgets: async (authToken: string, params: { group_id?: string, user_id?: string, owner_type?: string, period_type?: string, scope_type?: string, status?: string, search?: string, page?: number, limit?: number } = {}): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.group_id) searchParams.append('group_id', params.group_id);
    if (params.user_id) searchParams.append('user_id', params.user_id);
    if (params.owner_type) searchParams.append('owner_type', params.owner_type);
    if (params.period_type) searchParams.append('period_type', params.period_type);
    if (params.scope_type) searchParams.append('scope_type', params.scope_type);
    if (params.status) searchParams.append('status', params.status);
    if (params.search) searchParams.append('search', params.search);

    const res = await fetch(`${BASE_URL}/budgets?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch budgets');
    }

    return res.json();
  },

  getBudgetById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/budgets/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch budget');
    }

    return res.json();
  },

  createBudget: async (authToken: string, budgetData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/budgets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(budgetData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create budget');
    }

    return res.json();
  },

  updateBudget: async (authToken: string, id: string, budgetData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/budgets/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(budgetData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update budget');
    }

    return res.json();
  },

  deleteBudget: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/budgets/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete budget');
    }

    return res.json();
  },

  getBudgetTransactions: async (
    authToken: string,
    budgetId: string,
    params: {
      search?: string;
      type?: string;
      status?: string;
      category_id?: string;
      start_date?: string;
      end_date?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.search) searchParams.append('search', params.search);
    if (params.type) searchParams.append('type', params.type);
    if (params.status) searchParams.append('status', params.status);
    if (params.category_id) searchParams.append('category_id', params.category_id);
    if (params.start_date) searchParams.append('start_date', params.start_date);
    if (params.end_date) searchParams.append('end_date', params.end_date);

    const res = await fetch(`${BASE_URL}/budgets/${budgetId}/transactions?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch budget transactions');
    }

    return res.json();
  },

  getAllGoals: async (
    authToken: string,
    params: {
      owner_type?: string;
      group_id?: string;
      user_id?: string;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.owner_type) searchParams.append('owner_type', params.owner_type);
    if (params.group_id) searchParams.append('group_id', params.group_id);
    if (params.user_id) searchParams.append('user_id', params.user_id);
    if (params.status) searchParams.append('status', params.status);
    if (params.search) searchParams.append('search', params.search);

    const res = await fetch(`${BASE_URL}/goals?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch goals');
    }

    return res.json();
  },

  getGoalById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch goal');
    }

    return res.json();
  },

  createGoal: async (authToken: string, goalData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(goalData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create goal');
    }

    return res.json();
  },

  updateGoal: async (authToken: string, id: string, goalData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(goalData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update goal');
    }

    return res.json();
  },

  deleteGoal: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete goal');
    }

    return res.json();
  },

  depositGoal: async (authToken: string, id: string, data: { account_id?: string; amount: number; note?: string; date?: string }): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals/${id}/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to deposit into goal');
    }

    return res.json();
  },

  withdrawGoal: async (authToken: string, id: string, data: { account_id?: string; amount: number; note?: string; date?: string }): Promise<any> => {
    const res = await fetch(`${BASE_URL}/goals/${id}/withdraw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to withdraw from goal');
    }

    return res.json();
  },

  getGoalTransactions: async (
    authToken: string,
    id: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());

    const res = await fetch(`${BASE_URL}/goals/${id}/transactions?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch goal transactions');
    }

    return res.json();
  },

  // ==================== INSTITUTION API ====================
  getAllInstitutions: async (
    authToken: string,
    params: {
      search?: string;
      country?: string;
      is_active?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.search) searchParams.append('search', params.search);
    if (params.country) searchParams.append('country', params.country);
    if (params.is_active !== undefined) searchParams.append('is_active', params.is_active.toString());

    const res = await fetch(`${BASE_URL}/institutions?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch institutions');
    }

    return res.json();
  },

  getInstitutionById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/institutions/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch institution');
    }

    return res.json();
  },

  createInstitution: async (authToken: string, institutionData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/institutions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(institutionData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create institution');
    }

    return res.json();
  },

  updateInstitution: async (authToken: string, id: string, institutionData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/institutions/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(institutionData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update institution');
    }

    return res.json();
  },

  deleteInstitution: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/institutions/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete institution');
    }

    return res.json();
  },

  // ==================== ACCOUNT API ====================
  getAllAccounts: async (
    authToken: string,
    params: {
      institution_id?: string;
      account_type?: string;
      is_active?: boolean;
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.search) searchParams.append('search', params.search);
    if (params.institution_id) searchParams.append('institution_id', params.institution_id);
    if (params.account_type) searchParams.append('account_type', params.account_type);
    if (params.is_active !== undefined) searchParams.append('is_active', params.is_active.toString());

    const res = await fetch(`${BASE_URL}/accounts?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch accounts');
    }

    return res.json();
  },

  getAccountById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/accounts/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch account');
    }

    return res.json();
  },

  createAccount: async (authToken: string, accountData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(accountData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create account');
    }

    return res.json();
  },

  updateAccount: async (authToken: string, id: string, accountData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/accounts/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(accountData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update account');
    }

    return res.json();
  },

  deleteAccount: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/accounts/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete account');
    }

    return res.json();
  },

  // ==================== CARD API ====================
  getAllCards: async (
    authToken: string,
    params: {
      account_id?: string;
      card_type?: string;
      card_network?: string;
      is_active?: boolean;
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<any> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.search) searchParams.append('search', params.search);
    if (params.account_id) searchParams.append('account_id', params.account_id);
    if (params.card_type) searchParams.append('card_type', params.card_type);
    if (params.card_network) searchParams.append('card_network', params.card_network);
    if (params.is_active !== undefined) searchParams.append('is_active', params.is_active.toString());

    const res = await fetch(`${BASE_URL}/cards?${searchParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch cards');
    }

    return res.json();
  },

  getCardById: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/cards/${id}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to fetch card');
    }

    return res.json();
  },

  createCard: async (authToken: string, cardData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/cards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(cardData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to create card');
    }

    return res.json();
  },

  updateCard: async (authToken: string, id: string, cardData: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/cards/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(cardData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to update card');
    }

    return res.json();
  },

  getDocumentTypes: async (authToken: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/document-types?page=1&limit=100`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) throw new Error('Failed to fetch document types');
    return res.json();
  },

  createDocumentType: async (authToken: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/document-types`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to create document type'); }
    return res.json();
  },

  updateDocumentType: async (authToken: string, id: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/document-types/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to update document type'); }
    return res.json();
  },

  deleteDocumentType: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/document-types/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to delete document type'); }
    return res.json();
  },

  getDocuments: async (authToken: string, params: { page?: number; limit?: number; search?: string; status?: string; document_type_id?: string } = {}): Promise<any> => {
    const query = new URLSearchParams();
    query.set('page', String(params.page || 1)); query.set('limit', String(params.limit || 10));
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.document_type_id) query.set('document_type_id', params.document_type_id);
    const res = await fetch(`${BASE_URL}/documents?${query}`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const data = await res.json().catch(() => ({})); throw new Error(data.message || data.error || 'Failed to fetch documents'); }
    return res.json();
  },

  createDocument: async (authToken: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to create document'); }
    return res.json();
  },

  updateDocument: async (authToken: string, id: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/documents/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to update document'); }
    return res.json();
  },

  deleteDocument: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/documents/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to delete document'); }
    return res.json();
  },

  getComments: async (authToken: string, page = 1, limit = 10): Promise<any> => {
    const res = await fetch(`${BASE_URL}/comments?page=${page}&limit=${limit}`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to fetch comments'); }
    return res.json();
  },

  createComment: async (authToken: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to create comment'); }
    return res.json();
  },

  updateComment: async (authToken: string, id: string, data: any): Promise<any> => {
    const res = await fetch(`${BASE_URL}/comments/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to update comment'); }
    return res.json();
  },

  deleteComment: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/comments/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to delete comment'); }
    return res.json();
  },

  deleteCard: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/cards/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || 'Failed to delete card');
    }

    return res.json();
  },

  getAllJobs: async (authToken: string, params: { page?: number; limit?: number; search?: string; status?: string; priority?: string } = {}): Promise<any> => {
    const query = new URLSearchParams({ page: String(params.page || 1), limit: String(params.limit || 100) });
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.priority) query.set('priority', params.priority);
    const res = await fetch(`${BASE_URL}/jobs?${query}`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to fetch jobs'); }
    return res.json();
  },

  createJob: async (authToken: string, data: Record<string, unknown>): Promise<any> => {
    const res = await fetch(`${BASE_URL}/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to create job'); }
    return res.json();
  },

  updateJob: async (authToken: string, id: string, data: Record<string, unknown>): Promise<any> => {
    const res = await fetch(`${BASE_URL}/jobs/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify(data) });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to update job'); }
    return res.json();
  },

  deleteJob: async (authToken: string, id: string): Promise<any> => {
    const res = await fetch(`${BASE_URL}/jobs/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Failed to delete job'); }
    return res.json();
  },

  downloadJobTemplate: async (authToken: string): Promise<Blob> => {
    const res = await fetch(`${BASE_URL}/jobs/import/template`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!res.ok) throw new Error('Không thể tải template Excel');
    return res.blob();
  },

  importJobs: async (authToken: string, file: File): Promise<any> => {
    const body = new FormData();
    body.append('file', file);
    const res = await fetch(`${BASE_URL}/jobs/import`, { method: 'POST', headers: { Authorization: `Bearer ${authToken}` }, body });
    if (!res.ok) { const error = await res.json().catch(() => ({})); throw new Error(error.message || error.error || 'Import công việc thất bại'); }
    return res.json();
  },

  getDashboard: async (authToken: string, params: { date_from?: string; date_to?: string; recent_limit?: number; upcoming_limit?: number } = {}): Promise<any> => {
    const query = new URLSearchParams();
    if (params.date_from) query.set('date_from', params.date_from);
    if (params.date_to) query.set('date_to', params.date_to);
    if (params.recent_limit !== undefined) query.set('recent_limit', String(params.recent_limit));
    if (params.upcoming_limit !== undefined) query.set('upcoming_limit', String(params.upcoming_limit));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`${BASE_URL}/dashboard${suffix}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.message || error.error || 'Failed to fetch dashboard');
    }
    return res.json();
  }
};
