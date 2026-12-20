/**
 * Pure financial calculators for marketplace tools. Not loan offers or guarantees.
 */

export type MortgageInput = {
  propertyPrice: number;
  downPayment: number;
  annualInterestRate: number;
  loanTermYears: number;
};

export type MortgageResult = {
  loanAmount: number;
  monthlyPayment: number;
  totalInterest: number;
  totalRepayment: number;
};

export function calculateMortgage(input: MortgageInput): MortgageResult {
  const loanAmount = Math.max(0, input.propertyPrice - input.downPayment);
  const monthlyRate = input.annualInterestRate / 100 / 12;
  const months = input.loanTermYears * 12;
  let monthlyPayment = 0;
  if (months <= 0) {
    monthlyPayment = loanAmount;
  } else if (monthlyRate === 0) {
    monthlyPayment = loanAmount / months;
  } else {
    const factor = (1 + monthlyRate) ** months;
    monthlyPayment = (loanAmount * monthlyRate * factor) / (factor - 1);
  }
  const totalRepayment = monthlyPayment * months;
  const totalInterest = Math.max(0, totalRepayment - loanAmount);
  return {
    loanAmount,
    monthlyPayment,
    totalInterest,
    totalRepayment,
  };
}

export type RentalYieldInput = {
  purchasePrice: number;
  monthlyRent: number;
  annualExpenses: number;
};

export type RentalYieldResult = {
  annualGrossRent: number;
  grossYieldPct: number;
  netYieldPct: number;
};

export function calculateRentalYield(input: RentalYieldInput): RentalYieldResult {
  const annualGrossRent = input.monthlyRent * 12;
  const grossYieldPct =
    input.purchasePrice > 0 ? (annualGrossRent / input.purchasePrice) * 100 : 0;
  const netYieldPct =
    input.purchasePrice > 0
      ? ((annualGrossRent - input.annualExpenses) / input.purchasePrice) * 100
      : 0;
  return { annualGrossRent, grossYieldPct, netYieldPct };
}

export type InvestmentInput = {
  purchasePrice: number;
  acquisitionCosts: number;
  renovationCosts: number;
  monthlyRent: number;
  annualOperatingExpenses: number;
};

export type InvestmentResult = {
  totalInvested: number;
  annualNetIncome: number;
  cashOnCashReturnPct: number;
};

export function calculateInvestmentReturn(input: InvestmentInput): InvestmentResult {
  const totalInvested =
    input.purchasePrice + input.acquisitionCosts + input.renovationCosts;
  const annualNetIncome = input.monthlyRent * 12 - input.annualOperatingExpenses;
  const cashOnCashReturnPct =
    totalInvested > 0 ? (annualNetIncome / totalInvested) * 100 : 0;
  return { totalInvested, annualNetIncome, cashOnCashReturnPct };
}

export type AffordabilityInput = {
  monthlyIncome: number;
  monthlyDebts: number;
  maxPaymentSharePct: number;
  annualInterestRate: number;
  loanTermYears: number;
  downPayment: number;
};

export type AffordabilityResult = {
  affordableMonthlyPayment: number;
  estimatedAffordablePrice: number;
};

export function calculateAffordability(input: AffordabilityInput): AffordabilityResult {
  const affordableMonthlyPayment = Math.max(
    0,
    input.monthlyIncome * (input.maxPaymentSharePct / 100) - input.monthlyDebts,
  );
  const monthlyRate = input.annualInterestRate / 100 / 12;
  const months = input.loanTermYears * 12;
  let maxLoan = 0;
  if (months > 0 && monthlyRate > 0) {
    const factor = (1 + monthlyRate) ** months;
    maxLoan = (affordableMonthlyPayment * (factor - 1)) / (monthlyRate * factor);
  } else if (months > 0) {
    maxLoan = affordableMonthlyPayment * months;
  }
  const estimatedAffordablePrice = maxLoan + input.downPayment;
  return { affordableMonthlyPayment, estimatedAffordablePrice };
}