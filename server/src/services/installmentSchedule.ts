import { Timestamp } from 'firebase-admin/firestore'

export type InstallmentStatus = 'UPCOMING' | 'DUE' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE'

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function buildInstallments({ loanDocumentId, loanId, customerId, totalRepayment, installmentAmount, numberOfInstallments, firstDueDate }: { loanDocumentId: string; loanId: string; customerId: string; totalRepayment: number; installmentAmount: number; numberOfInstallments: number; firstDueDate: string }) {
  const installments = []
  let allocated = 0
  const firstDate = new Date(`${firstDueDate}T00:00:00`)

  for (let number = 1; number <= numberOfInstallments; number += 1) {
    const targetMonth = firstDate.getMonth() + number - 1
    const lastDayOfMonth = new Date(firstDate.getFullYear(), targetMonth + 1, 0).getDate()
    const dueDate = new Date(firstDate.getFullYear(), targetMonth, Math.min(firstDate.getDate(), lastDayOfMonth))
    const amountDue = number === numberOfInstallments ? roundMoney(totalRepayment - allocated) : installmentAmount
    allocated = roundMoney(allocated + amountDue)
    installments.push({
      installmentId: `${loanId}-INST-${String(number).padStart(3, '0')}`,
      loanId: loanDocumentId,
      loanDisplayId: loanId,
      customerId,
      installmentNumber: number,
      dueDate: `${dueDate.getFullYear()}-${String(dueDate.getMonth() + 1).padStart(2, '0')}-${String(dueDate.getDate()).padStart(2, '0')}`,
      amountDue,
      amountPaid: 0,
      remainingAmount: amountDue,
      status: 'UPCOMING' as InstallmentStatus,
      paidDate: null,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    })
  }

  return installments
}

export function getInstallmentStatus(dueDate: string, amountPaid: number, remainingAmount: number, today = new Date()) {
  if (remainingAmount <= 0) return 'PAID' as InstallmentStatus
  const due = new Date(`${dueDate}T23:59:59`)
  if (today > due) return 'OVERDUE' as InstallmentStatus
  if (amountPaid > 0) return 'PARTIALLY_PAID' as InstallmentStatus
  if (today.toISOString().slice(0, 10) === dueDate) return 'DUE' as InstallmentStatus
  return 'UPCOMING' as InstallmentStatus
}
