import { getFirebaseAuth } from '../config/firebase'
import type { Customer, CustomerFormData } from '../types/customer'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const user = getFirebaseAuth().currentUser
  if (!user) {
    throw new Error('Please sign in before managing customers.')
  }

  const token = await user.getIdToken()
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const result = (await response.json()) as { success: boolean; message?: string } & T

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? 'Customer request failed.')
  }

  return result
}

export async function listCustomers() {
  return request<{ customers: Customer[] }>('/api/customers')
}

export async function getCustomer(id: string) {
  return request<{ customer: Customer }>(`/api/customers/${id}`)
}

export async function createCustomer(data: CustomerFormData) {
  return request<{ customer: Customer }>('/api/customers', { method: 'POST', body: JSON.stringify({ ...data, monthlyIncome: Number(data.monthlyIncome) }) })
}

export async function updateCustomer(id: string, data: CustomerFormData, status: Customer['status']) {
  return request<{ customer: Customer }>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify({ ...data, monthlyIncome: Number(data.monthlyIncome), status }) })
}

export async function updateCustomerStatus(id: string, status: Customer['status']) {
  return request<{ message: string }>(`/api/customers/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
}
