export type InterestType = 'FLAT' | 'REDUCING'
export type LoanStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'COMPLETED' | 'OVERDUE' | 'REJECTED'

export interface LoanFormData {
  customerId: string
  principalAmount: string
  interestRate: string
  interestType: InterestType
  durationMonths: string
  startDate: string
  firstDueDate: string
  notes: string
}

export interface Loan {
  id: string
  loanId: string
  customerId: string
  customerName: string
  customerPhone?: string
  customerIdNumber?: string
  principalAmount: number
  interestRate: number
  interestType: InterestType
  durationMonths: number
  totalInterest: number
  totalRepayment: number
  installmentAmount: number
  numberOfInstallments: number
  startDate: string
  firstDueDate: string
  status: LoanStatus
  paidAmount: number
  outstandingAmount: number
  notes: string
  createdAt: string | null
  updatedAt: string | null
  createdBy: string
  installments?: import('./payment').Installment[]
  customer?: {
    id: string
    customerId?: string
    fullName: string
    phone: string
    email?: string
  }
}

export interface LoanCalculation {
  totalInterest: number
  totalRepayment: number
  installmentAmount: number
  numberOfInstallments: number
}
