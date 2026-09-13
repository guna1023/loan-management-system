import { Router } from 'express'
import { Timestamp } from 'firebase-admin/firestore'
import { z } from 'zod'
import { getFirestoreDb } from '../config/firebase.js'
import { getInstallmentStatus } from '../services/installmentSchedule.js'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'

const router = Router()
const paymentSchema = z.object({
  loanId: z.string().min(1, 'Select a loan.'),
  installmentId: z.string().min(1, 'Select an installment.'),
  amount: z.coerce.number().positive('Payment amount must be positive.'),
  paymentDate: z.string().date('Enter a valid payment date.'),
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'UPI', 'OTHER']),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/, 'Payment request is invalid.'),
})

function serialize(data: FirebaseFirestore.DocumentData) {
  return { ...data, createdAt: data.createdAt?.toDate?.().toISOString() ?? null, updatedAt: data.updatedAt?.toDate?.().toISOString() ?? null }
}

router.use(requireAuth)

router.get('/installments', async (_request, response) => {
  try {
    const snapshot = await getFirestoreDb().collection('installments').get()
    const installments = snapshot.docs.map((document) => { const data = document.data(); return { id: document.id, ...data, status: getInstallmentStatus(data.dueDate, Number(data.amountPaid), Number(data.remainingAmount)) } })
    response.json({ success: true, installments })
  } catch (error) {
    console.error('All installment list failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load installments.' })
  }
})

router.get('/installments/:loanId', async (request, response) => {
  try {
    const database = getFirestoreDb()
    const loanSnapshot = await database.collection('loans').doc(request.params.loanId).get()
    let snapshot = await database.collection('installments').where('loanId', '==', request.params.loanId).get()
    if (snapshot.empty && loanSnapshot.exists && loanSnapshot.data()?.loanId) snapshot = await database.collection('installments').where('loanId', '==', loanSnapshot.data()?.loanId).get()
    const installments: Array<FirebaseFirestore.DocumentData & { id: string }> = snapshot.docs.map((document) => {
      const data = document.data() as FirebaseFirestore.DocumentData
      const status = getInstallmentStatus(data.dueDate, Number(data.amountPaid), Number(data.remainingAmount))
      return { id: document.id, ...data, status }
    })
    installments.sort((a, b) => Number(a.installmentNumber) - Number(b.installmentNumber))
    response.json({ success: true, installments })
  } catch (error) {
    console.error('Installment list failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load installments.' })
  }
})

router.get('/', async (request, response) => {
  try {
    let query: FirebaseFirestore.Query = getFirestoreDb().collection('payments')
    if (request.query.loanId) query = query.where('loanId', '==', String(request.query.loanId))
    const snapshot = await query.get()
    const payments: Array<FirebaseFirestore.DocumentData & { id: string }> = snapshot.docs.map((document) => ({ id: document.id, ...serialize(document.data() as FirebaseFirestore.DocumentData) }))
    payments.sort((a, b) => String(b.paymentDate).localeCompare(String(a.paymentDate)))
    response.json({ success: true, payments })
  } catch (error) {
    console.error('Payment list failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load payment history.' })
  }
})

router.post('/', async (request: AuthenticatedRequest, response) => {
  const parsed = paymentSchema.safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? 'Please check the payment details.' })
    return
  }
  if (!request.authUser) {
    response.status(401).json({ success: false, message: 'Authentication is required.' })
    return
  }

  try {
    const database = getFirestoreDb()
    const loanReference = database.collection('loans').doc(parsed.data.loanId)
    const installmentReference = database.collection('installments').doc(parsed.data.installmentId)
    const idempotencyReference = database.collection('payments').doc(parsed.data.idempotencyKey)

    const result = await database.runTransaction(async (transaction) => {
      const [loanSnapshot, installmentSnapshot, idempotencySnapshot] = await Promise.all([transaction.get(loanReference), transaction.get(installmentReference), transaction.get(idempotencyReference)])
      if (idempotencySnapshot.exists) throw new Error('DUPLICATE_PAYMENT')
      if (!loanSnapshot.exists) throw new Error('LOAN_NOT_FOUND')
      if (!installmentSnapshot.exists) throw new Error('INSTALLMENT_NOT_FOUND')
      const loan = loanSnapshot.data() ?? {}
      const installment = installmentSnapshot.data() ?? {}
      if (installment.loanId !== parsed.data.loanId && installment.loanId !== loan.loanId) throw new Error('INSTALLMENT_MISMATCH')
      const remaining = Number(installment.remainingAmount)
      if (parsed.data.amount > remaining + 0.001) throw new Error('PAYMENT_EXCEEDS_REMAINING')
      const customerRef = database.collection('customers').doc(String(loan.customerId))
      const customerSnapshot = await transaction.get(customerRef)
      const customer = customerSnapshot.data() ?? {}
      const now = Timestamp.now()
      const installmentRemaining = Math.max(0, Math.round((remaining - parsed.data.amount) * 100) / 100)
      const installmentPaid = Math.round((Number(installment.amountPaid) + parsed.data.amount) * 100) / 100
      const installmentStatus = getInstallmentStatus(installment.dueDate, installmentPaid, installmentRemaining)
      const loanPaid = Math.round((Number(loan.paidAmount) + parsed.data.amount) * 100) / 100
      const loanOutstanding = Math.max(0, Math.round((Number(loan.totalRepayment) - loanPaid) * 100) / 100)
      const loanStatus = loanOutstanding <= 0 ? 'COMPLETED' : loan.status === 'COMPLETED' ? 'ACTIVE' : loan.status
      const paymentId = `PAY-${idempotencyReference.id.slice(0, 8).toUpperCase()}`
      transaction.set(idempotencyReference, { paymentId, idempotencyKey: parsed.data.idempotencyKey, loanId: parsed.data.loanId, customerId: loan.customerId, installmentId: parsed.data.installmentId, amount: parsed.data.amount, paymentDate: parsed.data.paymentDate, paymentMethod: parsed.data.paymentMethod, reference: parsed.data.reference, notes: parsed.data.notes, createdAt: now, createdBy: request.authUser?.uid })
      transaction.update(installmentReference, { amountPaid: installmentPaid, remainingAmount: installmentRemaining, status: installmentStatus, paidDate: installmentRemaining <= 0 ? parsed.data.paymentDate : null, updatedAt: now })
      transaction.update(loanReference, { paidAmount: loanPaid, outstandingAmount: loanOutstanding, status: loanStatus, updatedAt: now })
      if (customerSnapshot.exists) transaction.update(customerRef, { totalPaid: Math.round((Number(customer.totalPaid ?? 0) + parsed.data.amount) * 100) / 100, totalOutstanding: Math.max(0, Math.round((Number(customer.totalOutstanding ?? 0) - parsed.data.amount) * 100) / 100), activeLoans: loanStatus === 'COMPLETED' && loan.status !== 'COMPLETED' ? Math.max(0, Number(customer.activeLoans ?? 0) - 1) : Number(customer.activeLoans ?? 0), updatedAt: now })
      transaction.set(database.collection('auditLogs').doc(), { action: 'PAYMENT_CREATED', entityType: 'PAYMENT', entityId: idempotencyReference.id, userId: request.authUser?.uid, description: `Payment ${paymentId} recorded`, timestamp: now })
      return { paymentId, amount: parsed.data.amount, loanPaid, loanOutstanding, installmentStatus }
    })
    response.status(201).json({ success: true, payment: result })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'LOAN_NOT_FOUND') return response.status(404).json({ success: false, message: 'Loan not found.' })
    if (message === 'INSTALLMENT_NOT_FOUND' || message === 'INSTALLMENT_MISMATCH') return response.status(404).json({ success: false, message: 'Installment not found for this loan.' })
    if (message === 'PAYMENT_EXCEEDS_REMAINING') return response.status(400).json({ success: false, message: 'Payment amount exceeds the installment remaining amount.' })
    if (message === 'DUPLICATE_PAYMENT') return response.status(409).json({ success: false, message: 'This payment request has already been recorded.' })
    console.error('Payment creation failed:', error)
    return response.status(500).json({ success: false, message: 'Payment could not be recorded.' })
  }
})

export default router
