export type ExpenseType = "FIXED" | "OPTIONAL";
export type HouseholdBudgetCategory = "VEGETABLES" | "GROCERIES";
export type UserRole = "ADMIN" | "DEBTOR";

export type RemoteIncomePayment = {
  id: string;
  receiptNumber: string;
  paymentDate: string;
  amountUsd: string;
  exchangeRateClp: string;
  amountClp: string;
  createdAt: string;
  appliedRatePercent: string;
  taxClp: string;
  netClp: string;
};

export type RemoteIncomeTaxRate = { effectiveMonth: string; ratePercent: string };
export type RemoteIncomeOverview = {
  payments: RemoteIncomePayment[];
  taxRates: RemoteIncomeTaxRate[];
};

export type ApiErrorResponse = {
  timestamp: string;
  status: number;
  error: string;
  message: string;
};

export type Debtor = {
  id: string;
  name: string;
  email: string;
  totalDebt: string;
  accessEnabled: boolean;
};

export type ListDebtorsResponse = {
  debtors: Debtor[];
};

export type CreateDebtorResponse = {
  debtorId: string;
};

export type CreateSalaryResponse = {
  id: string;
  amount: string;
  createdAt: string;
};

export type CreateSavingsGoalResponse = {
  id: string;
  amount: string;
  createdAt: string;
};

export type GetMonthlyFreeAmountResponse = {
  year: number;
  currentSalary: string;
  monthlySavingsGoal: string;
  monthlyFixedExpenses: string;
  monthlyOptionalExpenses: string;
  monthlyFreeAmount: string;
};

export type SalarySnapshotStatus = "PENDING" | "PAID";

export type SalarySnapshot = {
  id: string;
  debtorId: string;
  year: number;
  month: number;
  monthlyFreeAmount: string;
  halfFreeAmount: string;
  totalInstallmentsAmount: string;
  salaryColumnAmount: string;
  status: SalarySnapshotStatus;
  createdAt: string;
  paidAt: string | null;
};

export type SalaryPreviewResponse = {
  debtorId: string;
  year: number;
  month: number;
  totalUnpaidInstallments: string;
  salaryPreviewAmount: string;
  snapshot: SalarySnapshot | null;
};

export type PayMonthlySalaryResponse = {
  created: boolean;
  snapshot: SalarySnapshot;
};

export type RecurringExpense = {
  id: string;
  description: string;
  amount: string;
};

export type PendingItem = {
  completed: boolean;
  id: string;
  description: string;
  createdAt: string;
};

export type ListPendingsResponse = {
  pendings: PendingItem[];
};

export type CreatePendingResponse = {
  pendingId: string;
  description: string;
  createdAt: string;
};

export type ListRecurringExpensesResponse = {
  recurringExpenses: RecurringExpense[];
};

export type RecurringExpensesTotalResponse = {
  total: string;
};

export type CreateRecurringExpenseResponse = {
  recurringExpenseId: string;
};

export type UpdateRecurringExpenseResponse = {
  id: string;
  description: string;
  amount: string;
};

export type HouseholdBag = {
  id: string;
  name: string;
  emoji: string;
  monthlyAmount: string;
  spentAmount: string;
  remainingAmount: string;
  updatedAt: string;
};

export type ListHouseholdBagsResponse = {
  bags: HouseholdBag[];
};

export type CreateHouseholdBagResponse = {
  bag: HouseholdBag;
};

export type UpdateHouseholdBagBudgetResponse = {
  bag: HouseholdBag;
};

export type RegisterHouseholdBagMovementResponse = {
  bagId: string;
  amount: string;
  movementType: "EXPENSE" | "ADJUSTMENT" | "RESET";
  remainingAmount: string;
  updatedAt: string;
};

export type HouseholdBagMovementHistoryItem = {
  id: string;
  amount: string;
  type: "EXPENSE" | "ADJUSTMENT" | "RESET";
  createdAt: string;
  detail?: string;
};

export type GetHouseholdBagMovementHistoryResponse = {
  bagId: string;
  movements: HouseholdBagMovementHistoryItem[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
};

export type ResetHouseholdBagResponse = {
  bagId: string;
  monthlyAmount: string;
  remainingAmount: string;
  updatedAt: string;
};

export type ConfigureHouseholdBudgetResponse = {
  category: HouseholdBudgetCategory;
  monthlyAmount: string;
  remainingAmount: string;
  updatedAt: string;
};

export type RegisterHouseholdExpenseResponse = {
  category: HouseholdBudgetCategory;
  consumedAmount: string;
  remainingAmount: string;
  updatedAt: string;
};

export type ResetHouseholdBudgetResponse = {
  category: HouseholdBudgetCategory;
  monthlyAmount: string;
  remainingAmount: string;
  updatedAt: string;
};

export type HouseholdBudgetSummaryItem = {
  category: HouseholdBudgetCategory;
  monthlyAmount: string;
  spentAmount: string;
  remainingAmount: string;
};

export type GetHouseholdBudgetSummaryResponse = {
  budgets: HouseholdBudgetSummaryItem[];
};

export type CreateDebtResponse = {
  debtId: string;
};

export type Installment = {
  id: string;
  number: number;
  dueDate: string;
  paidAt: string | null;
  amount: string;
};

export type UnpaidInstallmentByMonthItem = {
  installmentId: string;
  debtId: string;
  debtDescription: string;
  installmentNumber: number;
  totalInstallments: number;
  dueDate: string;
  amount: string;
  totalDebtAmount: string;
  paid: boolean;
  paidAt: string | null;
};

export type GetUnpaidInstallmentsByMonthResponse = {
  debtorId: string;
  debtorName: string;
  debtorEmail: string;
  year: number;
  month: number;
  totalAmount: string;
  installments: UnpaidInstallmentByMonthItem[];
};

export type Debt = {
  id: string;
  description: string;
  totalAmount: string;
  createdAt: string;
  settled: boolean;
  installments: Installment[];
};

export type GetDebtDetailResponse = {
  id: string;
  name: string;
  email: string;
  debt: Debt;
};

export type UpdateDebtRequest = {
  description: string;
  totalAmount: number;
  installmentAmount: number;
  createdAt: string;
};

export type LoginResponse = {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  userId: string;
  email: string;
  role: UserRole;
  debtorId: string | null;
  mustChangePassword: boolean;
};

export type DebtorAccessResponse = {
  debtorId: string;
  email: string;
  enabled: boolean;
  password: string | null;
  passwordGenerated: boolean;
};

export type MonthlySummaryInstallmentItem = {
  installmentId: string;
  debtDescription: string;
  installmentNumber: number;
  totalInstallments: number;
  dueDate: string;
  amount: string;
  paid: boolean;
  paidAt: string | null;
};

export type MonthlySummaryReportResponse = {
  debtorId: string;
  debtorName: string;
  debtorEmail: string;
  year: number;
  month: number;
  monthlyFreeAmount: string;
  halfFreeAmount: string;
  totalInstallmentsAmount: string;
  salaryColumnAmount: string;
  salaryStatus: "PAID" | "PENDING" | null;
  salaryPaidAt: string | null;
  installments: MonthlySummaryInstallmentItem[];
};
