import { Router } from 'express'
import { Timestamp } from 'firebase-admin/firestore'
import { z } from 'zod'
import { getFirestoreDb } from '../config/firebase.js'
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'
import { calculateLoan, type InterestType } from '../services/loanCalculation.js'
import { buildInstallments } from '../services/installmentSchedule.js'
import { getInstallmentStatus } from '../services/installmentSchedule.js'

const router = Router()
const loanStatuses = ['PENDING', 'APPROVED', 'ACTIVE', 'COMPLETED', 'OVERDUE', 'REJECTED'] as const
const loanInputSchema = z.object({
  customerId: z.string().trim().min(1, 'Select a customer.'),
  principalAmount: z.coerce.number().positive('Loan amount must be positive.'),
  interestRate: z.coerce.number().nonnegative('Interest rate cannot be negative.'),
  interestType: z.enum(['FLAT', 'REDUCING']),
  durationMonths: z.coerce.number().int().positive('Duration must be a positive whole number.'),
  startDate: z.string().date('Enter a valid start date.'),
  firstDueDate: z.string().date('Enter a valid first due date.'),
  notes: z.string().trim().max(1000, 'Notes must be 1,000 characters or fewer.').optional().default(''),
})

function serializeLoan(id: string, data: FirebaseFirestore.DocumentData) {
  return {
    id,
    ...data,
    createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    updatedAt: data.updatedAt?.toDate?.().toISOString() ?? null,
  }
}

router.use(requireAuth)

router.get('/', async (_request, response) => {
  try {
    const database = getFirestoreDb()
    const [loanSnapshot, customerSnapshot] = await Promise.all([
      database.collection('loans').orderBy('createdAt', 'desc').get(),
      database.collection('customers').get(),
    ])
    const customersById = new Map(customerSnapshot.docs.map((document) => [document.id, document.data()]))
    const loans = loanSnapshot.docs.map((document) => {
      const loan = document.data()
      const customer = customersById.get(loan.customerId)
      return serializeLoan(document.id, {
        ...loan,
        customerName: customer?.fullName ?? loan.customerName ?? 'Unknown customer',
        customerPhone: customer?.phone ?? '',
        customerIdNumber: customer?.customerId ?? '',
      })
    })
    response.json({ success: true, loans })
  } catch (error) {
    console.error('Loan list failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load loans.' })
  }
})

router.get('/:id', async (request, response) => {
  try {
    const database = getFirestoreDb()
    const loanReference = database.collection('loans').doc(request.params.id)
    const loanSnapshot = await loanReference.get()
    if (!loanSnapshot.exists) {
      response.status(404).json({ success: false, message: 'Loan not found.' })
      return
    }
    const loan = loanSnapshot.data() ?? {}
    const customerSnapshot = await database.collection('customers').doc(loan.customerId).get()
    let installmentSnapshot = await database.collection('installments').where('loanId', '==', request.params.id).get()
    if (installmentSnapshot.empty && loan.loanId) installmentSnapshot = await database.collection('installments').where('loanId', '==', loan.loanId).get()
    const installmentsForResponse: Array<FirebaseFirestore.DocumentData & { id: string }> = installmentSnapshot.docs.map((document) => { const data = document.data() as FirebaseFirestore.DocumentData; return { id: document.id, ...data, status: getInstallmentStatus(data.dueDate, Number(data.amountPaid), Number(data.remainingAmount)) } })
    response.json({
      success: true,
      loan: serializeLoan(loanSnapshot.id, {
        ...loan,
        customer: customerSnapshot.exists ? { id: customerSnapshot.id, ...customerSnapshot.data() } : null,
        installments: installmentsForResponse.sort((a, b) => Number(a.installmentNumber) - Number(b.installmentNumber)),
      }),
    })
  } catch (error) {
    console.error('Loan details failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load loan details.' })
  }
})

router.post('/', async (request: AuthenticatedRequest, response) => {
  const parsed = loanInputSchema.safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? 'Please check the loan details.' })
    return
  }

  const authUser = request.authUser
  if (!authUser) {
    response.status(401).json({ success: false, message: 'Authentication is required.' })
    return
  }

  try {
    const database = getFirestoreDb()
    const result = calculateLoan({
      principalAmount: parsed.data.principalAmount,
      interestRate: parsed.data.interestRate,
      durationMonths: parsed.data.durationMonths,
      interestType: parsed.data.interestType as InterestType,
    })
    if (new Date(parsed.data.firstDueDate) < new Date(parsed.data.startDate)) {
      response.status(400).json({ success: false, message: 'First due date cannot be before the start date.' })
      return
    }

    const loanReference = database.collection('loans').doc()
    const counterReference = database.collection('settings').doc('counters')
    const customerReference = database.collection('customers').doc(parsed.data.customerId)
    const loan = await database.runTransaction(async (transaction) => {
      const [counterSnapshot, customerSnapshot] = await Promise.all([
        transaction.get(counterReference),
        transaction.get(customerReference),
      ])
      if (!customerSnapshot.exists) throw new Error('CUSTOMER_NOT_FOUND')
      const customer = customerSnapshot.data() ?? {}
      if (customer.status === 'INACTIVE') throw new Error('CUSTOMER_INACTIVE')
      const nextNumber = Number(counterSnapshot.data()?.nextLoanNumber ?? 1)
      const loanId = `LOAN-${String(nextNumber).padStart(4, '0')}`
      const now = Timestamp.now()
      const data = {
        loanId,
        customerId: parsed.data.customerId,
        customerName: customer.fullName,
        principalAmount: parsed.data.principalAmount,
        interestRate: parsed.data.interestRate,
        interestType: parsed.data.interestType,
        durationMonths: parsed.data.durationMonths,
        totalInterest: result.totalInterest,
        totalRepayment: result.totalRepayment,
        installmentAmount: result.installmentAmount,
        numberOfInstallments: result.numberOfInstallments,
        startDate: parsed.data.startDate,
        firstDueDate: parsed.data.firstDueDate,
        status: 'ACTIVE',
        paidAmount: 0,
        outstandingAmount: result.totalRepayment,
        notes: parsed.data.notes,
        createdAt: now,
        updatedAt: now,
        createdBy: authUser.uid,
      }
      transaction.set(loanReference, data)
      const installments = buildInstallments({ loanDocumentId: loanReference.id, loanId, customerId: parsed.data.customerId, totalRepayment: data.totalRepayment, installmentAmount: data.installmentAmount, numberOfInstallments: data.numberOfInstallments, firstDueDate: data.firstDueDate })
      installments.forEach((installment) => transaction.set(database.collection('installments').doc(), installment))
      transaction.set(counterReference, { nextLoanNumber: nextNumber + 1 }, { merge: true })
      transaction.update(customerReference, {
        activeLoans: Number(customer.activeLoans ?? 0) + 1,
        totalBorrowed: Number(customer.totalBorrowed ?? 0) + data.principalAmount,
        totalOutstanding: Number(customer.totalOutstanding ?? 0) + data.outstandingAmount,
        updatedAt: now,
      })
      return { id: loanReference.id, data }
    })

    response.status(201).json({ success: true, loan: serializeLoan(loan.id, loan.data) })
  } catch (error) {
    if (error instanceof Error && error.message === 'CUSTOMER_NOT_FOUND') {
      response.status(404).json({ success: false, message: 'Selected customer does not exist.' })
      return
    }
    if (error instanceof Error && error.message === 'CUSTOMER_INACTIVE') {
      response.status(400).json({ success: false, message: 'Inactive customers cannot receive a new loan.' })
      return
    }
    console.error('Loan creation failed:', error)
    response.status(500).json({ success: false, message: 'Unable to save loan.' })
  }
})

router.patch('/:id/status', requireAdmin, async (request, response) => {
  const parsed = z.object({ status: z.enum(loanStatuses) }).safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: 'Invalid loan status.' })
    return
  }
  try {
    const reference = getFirestoreDb().collection('loans').doc(String(request.params.id))
    const snapshot = await reference.get()
    if (!snapshot.exists) {
      response.status(404).json({ success: false, message: 'Loan not found.' })
      return
    }
    await reference.update({ status: parsed.data.status, updatedAt: Timestamp.now() })
    response.json({ success: true, message: 'Loan status updated.' })
  } catch (error) {
    console.error('Loan status update failed:', error)
    response.status(500).json({ success: false, message: 'Unable to update loan status.' })
  }
})

export default router
