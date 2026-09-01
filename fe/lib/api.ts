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

  depositGoal: async (authToken: string, id: string, data: { amount: number; note?: string; date?: string }): Promise<any> => {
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

  withdrawGoal: async (authToken: string, id: string, data: { amount: number; note?: string; date?: string }): Promise<any> => {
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
  }
};

