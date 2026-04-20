export type RepaymentMethod = 'EQUAL_INSTALLMENT' | 'EQUAL_PRINCIPAL';

export interface InterestStage {
  startMonth: number;
  endMonth: number;
  annualRate: number;
}

export interface LoanParams {
  amount: number; // 萬元
  years: number;
  months: number;
  graceYears: number;
  graceMonths: number;
  repaymentMethod: RepaymentMethod;
  interestStages: InterestStage[];
  fees: number; // 元
}

export interface AmortizationRow {
  period: number;
  principalRepayment: number;
  interestRepayment: number;
  totalRepayment: number;
  remainingBalance: number;
  interestRate: number;
}

export function useLoanCalculator() {
  const calculate = (params: LoanParams): AmortizationRow[] => {
    const totalMonths = params.years * 12 + params.months;
    const graceMonths = params.graceYears * 12 + params.graceMonths;
    const principal = params.amount * 10000;
    const schedule: AmortizationRow[] = [];

    let remainingBalance = principal;
    const amortizeMonths = totalMonths - graceMonths;

    for (let month = 1; month <= totalMonths; month++) {
      // Find current interest rate
      const stage = params.interestStages.find(s => month >= s.startMonth && month <= s.endMonth) 
                   || params.interestStages[params.interestStages.length - 1];
      const monthlyRate = (stage.annualRate / 100) / 12;

      let principalRepayment = 0;
      let interestRepayment = remainingBalance * monthlyRate;

      if (month <= graceMonths) {
        // Grace period: only interest
        principalRepayment = 0;
      } else {
        if (params.repaymentMethod === 'EQUAL_INSTALLMENT') {
          // Equal Installment formula for the remaining principal and remaining months
          // Note: if interest rate changes, the monthly payment usually gets recalculated
          // In the first bank site, they seem to show the constant rate for simplicity or handle it per stage.
          // Let's assume we recalculate at the start of amortization or if rate changes.
          
          const remainingAmortizeMonths = totalMonths - month + 1;
          
          // Payment = [P * i * (1+i)^n] / [(1+i)^n - 1]
          const payment = (remainingBalance * monthlyRate * Math.pow(1 + monthlyRate, remainingAmortizeMonths)) / 
                          (Math.pow(1 + monthlyRate, remainingAmortizeMonths) - 1);
          
          principalRepayment = payment - interestRepayment;
        } else {
          // Equal Principal
          principalRepayment = principal / amortizeMonths;
        }
      }

      // Adjust for last month rounding
      if (month === totalMonths) {
        principalRepayment = remainingBalance;
      }

      const totalRepayment = principalRepayment + interestRepayment;
      remainingBalance -= principalRepayment;

      schedule.push({
        period: month,
        principalRepayment: Math.round(principalRepayment),
        interestRepayment: Math.round(interestRepayment),
        totalRepayment: Math.round(totalRepayment),
        remainingBalance: Math.max(0, Math.round(remainingBalance)),
        interestRate: stage.annualRate
      });
    }

    return schedule;
  };

  return {
    calculate
  };
}
