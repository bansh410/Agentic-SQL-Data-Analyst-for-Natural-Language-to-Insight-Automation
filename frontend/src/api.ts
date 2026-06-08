export const API_URL = "http://localhost:8000/api";

export interface ChatResponse {
  intent: string;
  explanation: string;
  sql: string;
  table_title?: string;
  insight_summary: string;
  data_columns: string[];
  data_rows: any[][];
  chart_type: string;
  chart_labels_col: string | null;
  chart_data_col: string | null;
  error?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  role: 'admin' | 'user';
  name: string;
  org_name: string;
  detail?: string;
}

export interface TenantDatabase {
  id: number;
  name: string;
  schema_name: string;
  is_deleted: boolean;
  created_at: string;
}

export interface Organization {
  id: number;
  name: string;
  domain: string;
}

const getHeaders = () => {
  const saved = localStorage.getItem('auth_user');
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (saved) {
    try {
      const { token } = JSON.parse(saved);
      headers["Authorization"] = `Bearer ${token}`;
    } catch (e) {
      // ignore
    }
  }
  return headers;
};

export const fetchSchema = async (): Promise<string> => {
  const res = await fetch(`${API_URL}/schema`, { headers: getHeaders() });
  if (res.status === 401) throw new Error("Unauthorized");
  const data = await res.json();
  return data.schema;
};

export const fetchDatabases = async (): Promise<TenantDatabase[]> => {
  const res = await fetch(`${API_URL}/databases`, { headers: getHeaders() });
  return await res.json();
};

export const fetchDeletedDatabases = async (): Promise<TenantDatabase[]> => {
  const res = await fetch(`${API_URL}/admin/databases/deleted`, { headers: getHeaders() });
  return await res.json();
};

export const addDatabase = async (name: string, sql: string): Promise<TenantDatabase> => {
  const res = await fetch(`${API_URL}/admin/databases`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ name, sql })
  });
  return await res.json();
};

export const updateDatabase = async (id: number, name: string, sql: string): Promise<any> => {
  const res = await fetch(`${API_URL}/admin/databases/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify({ name, sql })
  });
  return await res.json();
};

export const deleteDatabase = async (id: number): Promise<any> => {
  const res = await fetch(`${API_URL}/admin/databases/${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  return await res.json();
};

export const restoreDatabase = async (id: number): Promise<any> => {
  const res = await fetch(`${API_URL}/admin/databases/${id}/restore`, {
    method: "POST",
    headers: getHeaders()
  });
  return await res.json();
};

export const fetchChat = async (query: string, databaseId?: number | null): Promise<ChatResponse> => {
  const res = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ query, database_id: databaseId })
  });
  const data = await res.json();
  if (data.detail) {
    return { error: data.detail } as ChatResponse;
  }
  return data;
};

export const loginUser = async (email: string, password: string): Promise<AuthResponse> => {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return await res.json();
};

export const adminSignup = async (formData: any): Promise<AuthResponse> => {
  const res = await fetch(`${API_URL}/auth/admin/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData)
  });
  return await res.json();
};

export const userSignup = async (formData: any): Promise<AuthResponse> => {
  const res = await fetch(`${API_URL}/auth/user/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData)
  });
  return await res.json();
};

export const fetchOrgs = async (): Promise<Organization[]> => {
  const res = await fetch(`${API_URL}/orgs`);
  return await res.json();
};

export const uploadAdminSchema = async (sql: string): Promise<{ message?: string; detail?: string }> => {
  const res = await fetch(`${API_URL}/admin/upload-db`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ sql })
  });
  return await res.json();
};

export const uploadExcelDatabase = async (name: string, file: File): Promise<TenantDatabase & { detail?: string }> => {
  const saved = localStorage.getItem('auth_user');
  let token = '';
  if (saved) {
    try { token = JSON.parse(saved).token; } catch (e) { /* ignore */ }
  }
  const form = new FormData();
  form.append('name', name);
  form.append('file', file);
  const res = await fetch(`${API_URL}/admin/databases/upload-excel`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }, // No Content-Type — let browser set multipart boundary
    body: form,
  });
  return await res.json();
};
