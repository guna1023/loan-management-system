import { Router } from 'express'
import { Timestamp } from 'firebase-admin/firestore'
import { z } from 'zod'
import { getFirestoreDb } from '../config/firebase.js'
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.js'

const router = Router()
const customerStatuses = ['ACTIVE', 'INACTIVE'] as const

const customerInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{7,19}$/, 'Enter a valid phone number.'),
  email: z.union([z.string().trim().email('Enter a valid email address.'), z.literal('')]).optional().default(''),
  address: z.string().trim().min(5, 'Address must be at least 5 characters.'),
  dateOfBirth: z.string().trim().optional().default(''),
  governmentIdType: z.string().trim().min(2, 'Government ID type is required.'),
  governmentIdNumber: z.string().trim().min(3, 'Government ID number must be at least 3 characters.'),
  occupation: z.string().trim().min(2, 'Occupation is required.'),
  monthlyIncome: z.coerce.number().positive('Monthly income must be a positive number.'),
  emergencyContactName: z.string().trim().min(2, 'Emergency contact name is required.'),
  emergencyContactPhone: z.string().trim().regex(/^[+\d][\d\s()-]{7,19}$/, 'Enter a valid emergency phone number.'),
  notes: z.string().trim().max(1000, 'Notes must be 1,000 characters or fewer.').optional().default(''),
})

const updateCustomerSchema = customerInputSchema.extend({
  status: z.enum(customerStatuses).optional(),
})

type CustomerInput = z.infer<typeof customerInputSchema>

function serializeCustomer(id: string, data: FirebaseFirestore.DocumentData) {
  return {
    id,
    ...data,
    createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    updatedAt: data.updatedAt?.toDate?.().toISOString() ?? null,
    activeLoans: Number(data.activeLoans ?? 0),
    totalBorrowed: Number(data.totalBorrowed ?? 0),
    totalPaid: Number(data.totalPaid ?? 0),
    totalOutstanding: Number(data.totalOutstanding ?? 0),
  }
}

router.use(requireAuth)

router.get('/', async (request, response) => {
  try {
    const snapshot = await getFirestoreDb().collection('customers').orderBy('createdAt', 'desc').get()
    response.json({ success: true, customers: snapshot.docs.map((document) => serializeCustomer(document.id, document.data())) })
  } catch (error) {
    console.error('Customer list failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load customers.' })
  }
})

router.get('/:id', async (request, response) => {
  try {
    const document = await getFirestoreDb().collection('customers').doc(request.params.id).get()
    if (!document.exists) {
      response.status(404).json({ success: false, message: 'Customer not found.' })
      return
    }
    response.json({ success: true, customer: serializeCustomer(document.id, document.data() ?? {}) })
  } catch (error) {
    console.error('Customer details failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load customer details.' })
  }
})

router.post('/', async (request: AuthenticatedRequest, response) => {
  const parsed = customerInputSchema.safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? 'Please check the customer details.' })
    return
  }

  try {
    const database = getFirestoreDb()
    const customerReference = database.collection('customers').doc()
    const counterReference = database.collection('settings').doc('counters')
    const authUser = request.authUser
    if (!authUser) {
      response.status(401).json({ success: false, message: 'Authentication is required.' })
      return
    }

    const customer = await database.runTransaction(async (transaction) => {
      const counterSnapshot = await transaction.get(counterReference)
      const nextNumber = Number(counterSnapshot.data()?.nextCustomerNumber ?? 1)
      const customerId = `CUST-${String(nextNumber).padStart(4, '0')}`
      const now = Timestamp.now()
      const data = {
        customerId,
        ...parsed.data,
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
        createdBy: authUser.uid,
      }
      transaction.set(customerReference, data)
      transaction.set(counterReference, { nextCustomerNumber: nextNumber + 1 }, { merge: true })
      return { id: customerReference.id, data }
    })

    response.status(201).json({ success: true, customer: serializeCustomer(customer.id, customer.data) })
  } catch (error) {
    console.error('Customer creation failed:', error)
    response.status(500).json({ success: false, message: 'Unable to save customer.' })
  }
})

router.put('/:id', async (request: AuthenticatedRequest, response) => {
  const parsed = updateCustomerSchema.safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? 'Please check the customer details.' })
    return
  }

  try {
    const reference = getFirestoreDb().collection('customers').doc(String(request.params.id))
    const snapshot = await reference.get()
    if (!snapshot.exists) {
      response.status(404).json({ success: false, message: 'Customer not found.' })
      return
    }

    const updates = { ...parsed.data, updatedAt: Timestamp.now() }
    await reference.update(updates)
    const updated = await reference.get()
    response.json({ success: true, customer: serializeCustomer(updated.id, updated.data() ?? {}) })
  } catch (error) {
    console.error('Customer update failed:', error)
    response.status(500).json({ success: false, message: 'Unable to update customer.' })
  }
})

router.patch('/:id/status', async (request, response) => {
  const parsed = z.object({ status: z.enum(customerStatuses) }).safeParse(request.body)
  if (!parsed.success) {
    response.status(400).json({ success: false, message: 'Status must be ACTIVE or INACTIVE.' })
    return
  }

  try {
    const reference = getFirestoreDb().collection('customers').doc(request.params.id)
    const snapshot = await reference.get()
    if (!snapshot.exists) {
      response.status(404).json({ success: false, message: 'Customer not found.' })
      return
    }

    await reference.update({ status: parsed.data.status, updatedAt: Timestamp.now() })
    response.json({ success: true, message: `Customer marked ${parsed.data.status.toLowerCase()}.` })
  } catch (error) {
    console.error('Customer status update failed:', error)
    response.status(500).json({ success: false, message: 'Unable to update customer status.' })
  }
})

export default router
