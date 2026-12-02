import { api } from './http.js';

export async function getDashboard() {
  const { data } = await api.get('/dashboard');
  return data.data;
}
