export type InterestType = 'FLAT' | 'REDUCING'

export interface LoanCalculationInput {
  principalAmount: number
  interestRate: number
  durationMonths: number
  interestType: InterestType
}

export interface LoanCalculationResult {
  totalInterest: number
  totalRepayment: number
  installmentAmount: number
  numberOfInstallments: number
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calculateLoan(input: LoanCalculationInput): LoanCalculationResult {
  if (!Number.isFinite(input.principalAmount) || input.principalAmount <= 0) {
    throw new Error('Loan amount must be a positive number.')
  }
  if (!Number.isFinite(input.interestRate) || input.interestRate < 0) {
    throw new Error('Interest rate cannot be negative.')
  }
  if (!Number.isInteger(input.durationMonths) || input.durationMonths <= 0) {
    throw new Error('Duration must be a positive whole number of months.')
  }

  const numberOfInstallments = input.durationMonths
  const monthlyRate = input.interestRate / 100
  let totalInterest: number
  let installmentAmount: number

  if (input.interestType === 'FLAT') {
    totalInterest = input.principalAmount * monthlyRate * input.durationMonths
    installmentAmount = (input.principalAmount + totalInterest) / numberOfInstallments
  } else if (monthlyRate === 0) {
    totalInterest = 0
    installmentAmount = input.principalAmount / numberOfInstallments
  } else {
    installmentAmount = input.principalAmount * monthlyRate * ((1 + monthlyRate) ** numberOfInstallments) / (((1 + monthlyRate) ** numberOfInstallments) - 1)
    const totalRepayment = installmentAmount * numberOfInstallments
    totalInterest = totalRepayment - input.principalAmount
  }

  totalInterest = roundMoney(totalInterest)
  const totalRepayment = roundMoney(input.principalAmount + totalInterest)
  installmentAmount = roundMoney(totalRepayment / numberOfInstallments)

  return {
    totalInterest,
    totalRepayment,
    installmentAmount,
    numberOfInstallments,
  }
}
