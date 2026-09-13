export type CustomerStatus = 'ACTIVE' | 'INACTIVE'

export interface CustomerFormData {
  fullName: string
  phone: string
  email: string
  address: string
  dateOfBirth: string
  governmentIdType: string
  governmentIdNumber: string
  occupation: string
  monthlyIncome: string
  emergencyContactName: string
  emergencyContactPhone: string
  notes: string
}

export interface Customer extends Omit<CustomerFormData, 'monthlyIncome'> {
  id: string
  customerId: string
  monthlyIncome: number
  status: CustomerStatus
  createdAt: string | null
  updatedAt: string | null
  createdBy: string
  activeLoans: number
  totalBorrowed: number
  totalPaid: number
  totalOutstanding: number
}
