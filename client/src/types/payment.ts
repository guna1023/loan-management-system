export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'UPI' | 'OTHER'
export type InstallmentStatus = 'UPCOMING' | 'DUE' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE'

export interface Installment {
  id: string
  installmentId: string
  loanId: string
  customerId: string
  installmentNumber: number
  dueDate: string
  amountDue: number
  amountPaid: number
  remainingAmount: number
  status: InstallmentStatus
  paidDate: string | null
}

export interface Payment {
  id: string
  paymentId: string
  loanId: string
  customerId: string
  installmentId: string
  amount: number
  paymentDate: string
  paymentMethod: PaymentMethod
  reference: string
  notes: string
  createdAt: string | null
}
