import type {
  ApiErrorResponse,
  CreateDebtResponse,
  CreateDebtorResponse,
  CreateHouseholdBagResponse,
  DebtorAccessResponse,
  ConfigureHouseholdBudgetResponse,
  GetDebtDetailResponse,
  GetHouseholdBagMovementHistoryResponse,
  GetHouseholdBudgetSummaryResponse,
  ListHouseholdBagsResponse,
  CreatePendingResponse,
  CreateRecurringExpenseResponse,
  CreateSavingsGoalResponse,
  CreateSalaryResponse,
  ExpenseType,
  GetMonthlyFreeAmountResponse,
  LoginResponse,
  ListPendingsResponse,
  MonthlySummaryReportResponse,
  SalaryPreviewResponse,
  PayMonthlySalaryResponse,
  GetUnpaidInstallmentsByMonthResponse,
  ListDebtorsResponse,
  ListRecurringExpensesResponse,
  RecurringExpensesTotalResponse,
  RegisterHouseholdBagMovementResponse,
  RegisterHouseholdExpenseResponse,
  ResetHouseholdBagResponse,
  ResetHouseholdBudgetResponse,
  RemoteIncomeOverview,
  RemoteIncomePayment,
  RemoteIncomeTaxRate,
  UpdateHouseholdBagBudgetResponse,
  UpdateRecurringExpenseResponse
} from "../types";

type RequestOptions = RequestInit & {
  bodyJson?: unknown;
};

const API_BASE_PATH = (import.meta.env.VITE_API_BASE_PATH ?? "/api").replace(/\/$/, "");
let authToken: string | null = null;

class ApiClientError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

function resolvePath(path: string): string {
  if (path === "/api" || path.startsWith("/api/")) {
    return path.replace(/^\/api(?=\/|$)/, API_BASE_PATH);
  }
  return path;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { bodyJson, headers, ...rest } = options;
  const resolvedPath = resolvePath(path);

  const response = await fetch(resolvedPath, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers
    },
    body: bodyJson !== undefined ? JSON.stringify(bodyJson) : rest.body
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;

    try {
      const apiError = (await response.json()) as Partial<ApiErrorResponse>;
      if (typeof apiError.message === "string" && apiError.message.trim().length > 0) {
        message = apiError.message;
      }
    } catch {
      // Use fallback message when backend returns no JSON body.
    }

    throw new ApiClientError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export { ApiClientError };

export const api = {
  setAuthToken(token: string | null) {
    authToken = token;
  },
  getRemoteIncomeOverview() {
    return request<RemoteIncomeOverview>("/api/remote-income");
  },
  createRemoteIncomePayment(payload: Pick<RemoteIncomePayment, "receiptNumber" | "paymentDate" | "amountUsd" | "exchangeRateClp" | "amountClp">) {
    return request<RemoteIncomePayment>("/api/remote-income/payments", { method: "POST", bodyJson: payload });
  },
  setRemoteIncomeTaxRate(payload: RemoteIncomeTaxRate) {
    return request<RemoteIncomeTaxRate>("/api/remote-income/tax-rates", { method: "PUT", bodyJson: payload });
  },
  login(payload: { email: string; password: string }) {
    return request<LoginResponse>("/api/auth/login", {
      method: "POST",
      bodyJson: payload
    });
  },
  logout() {
    return request<void>("/api/auth/logout", {
      method: "POST"
    });
  },
  changePassword(payload: { newPassword: string }) {
    return request<void>("/api/auth/change-password", {
      method: "POST",
      bodyJson: payload
    });
  },
  listDebtors() {
    return request<ListDebtorsResponse>("/api/debtors");
  },
  createDebtor(payload: { name: string; email: string }) {
    return request<CreateDebtorResponse>("/api/debtors", {
      method: "POST",
      bodyJson: payload
    });
  },
  createSalary(payload: { amount: number }) {
    return request<CreateSalaryResponse>("/api/salaries", {
      method: "POST",
      bodyJson: payload
    });
  },
  createSavingsGoal(payload: { amount: number }) {
    return request<CreateSavingsGoalResponse>("/api/savings-goals", {
      method: "POST",
      bodyJson: payload
    });
  },
  getMonthlyFreeAmount(year?: number) {
    const params = new URLSearchParams();
    if (typeof year === "number") params.set("year", String(year));
    const query = params.toString();
    return request<GetMonthlyFreeAmountResponse>(
      `/api/financial-plan/monthly-free-amount${query ? `?${query}` : ""}`
    );
  },
  getSalaryPreview(payload: { debtorId: string; year: number; month: number }) {
    const params = new URLSearchParams({
      debtorId: payload.debtorId,
      year: String(payload.year),
      month: String(payload.month)
    });
    return request<SalaryPreviewResponse>(`/api/salary-snapshots/preview?${params.toString()}`);
  },
  payMonthlySalary(payload: { debtorId: string; year: number; month: number; paymentDate: string }) {
    return request<PayMonthlySalaryResponse>("/api/salary-snapshots/pay", {
      method: "POST",
      bodyJson: payload
    });
  },
  getMonthlySummaryReport(payload: { debtorId: string; year: number; month: number }) {
    const params = new URLSearchParams({
      debtorId: payload.debtorId,
      year: String(payload.year),
      month: String(payload.month)
    });
    return request<MonthlySummaryReportResponse>(`/api/reports/monthly-summary?${params.toString()}`);
  },
  createRecurringExpense(payload: { description: string; amount: number; type: ExpenseType }) {
    return request<CreateRecurringExpenseResponse>("/api/recurring-expenses", {
      method: "POST",
      bodyJson: payload
    });
  },
  listPendings() {
    return request<ListPendingsResponse>("/api/pendings");
  },
  createPending(payload: { description: string }) {
    return request<CreatePendingResponse>("/api/pendings", {
      method: "POST",
      bodyJson: payload
    });
  },
  setPendingCompletion(id: string, completed: boolean) {
    return request<void>(`/api/pendings/${id}/completion`, {
      method: "PUT",
      bodyJson: { completed }
    });
  },
  deletePending(id: string) {
    return request<void>(`/api/pendings/${id}`, {
      method: "DELETE"
    });
  },
  listRecurringExpenses(type: ExpenseType) {
    const params = new URLSearchParams({ type });
    return request<ListRecurringExpensesResponse>(`/api/recurring-expenses?${params.toString()}`);
  },
  getRecurringExpenseTotal(type: ExpenseType) {
    const params = new URLSearchParams({ type });
    return request<RecurringExpensesTotalResponse>(`/api/recurring-expenses/total?${params.toString()}`);
  },
  listHouseholdBags() {
    return request<ListHouseholdBagsResponse>("/api/household-budgets");
  },
  createHouseholdBag(payload: { name: string; emoji: string; monthlyAmount: number }) {
    return request<CreateHouseholdBagResponse>("/api/household-budgets", {
      method: "POST",
      bodyJson: payload
    });
  },
  updateHouseholdBagBudget(payload: { bagId: string; monthlyAmount: number }) {
    return request<UpdateHouseholdBagBudgetResponse>(`/api/household-budgets/${payload.bagId}/budget`, {
      method: "PUT",
      bodyJson: { monthlyAmount: payload.monthlyAmount }
    });
  },
  registerHouseholdBagMovement(payload: {
    bagId: string;
    amount: number;
    detail?: string;
  }) {
    return request<RegisterHouseholdBagMovementResponse>(`/api/household-budgets/${payload.bagId}/movements`, {
      method: "POST",
      bodyJson: { amount: payload.amount, detail: payload.detail }
    });
  },
  getHouseholdBagMovementHistory(bagId: string, page = 0, size = 3) {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return request<GetHouseholdBagMovementHistoryResponse>(
      `/api/household-budgets/${bagId}/movements?${params.toString()}`
    );
  },
  deleteHouseholdBag(bagId: string) {
    return request<void>(`/api/household-budgets/${bagId}`, {
      method: "DELETE"
    });
  },
  resetHouseholdBag(bagId: string) {
    return request<ResetHouseholdBagResponse>(`/api/household-budgets/${bagId}/reset`, {
      method: "POST"
    });
  },
  getHouseholdBudgetSummary() {
    return request<GetHouseholdBudgetSummaryResponse>("/api/household-budgets/summary");
  },
  configureHouseholdBudget(payload: { category: "VEGETABLES" | "GROCERIES"; monthlyAmount: number }) {
    return request<ConfigureHouseholdBudgetResponse>(`/api/household-budgets/${payload.category}`, {
      method: "PUT",
      bodyJson: { monthlyAmount: payload.monthlyAmount }
    });
  },
  registerHouseholdExpense(payload: {
    category: "VEGETABLES" | "GROCERIES";
    amount: number;
  }) {
    return request<RegisterHouseholdExpenseResponse>("/api/household-budgets/expenses", {
      method: "POST",
      bodyJson: payload
    });
  },
  resetHouseholdBudget(category: "VEGETABLES" | "GROCERIES") {
    return request<ResetHouseholdBudgetResponse>(`/api/household-budgets/${category}/reset`, {
      method: "POST"
    });
  },
  updateRecurringExpense(id: string, payload: { description: string; amount: number }) {
    return request<UpdateRecurringExpenseResponse>(`/api/recurring-expenses/${id}`, {
      method: "PATCH",
      bodyJson: payload
    });
  },
  deleteRecurringExpense(id: string) {
    return request<void>(`/api/recurring-expenses/${id}`, {
      method: "DELETE"
    });
  },
  createDebt(payload: {
    debt: { debtorId: string; description: string; totalAmount: number };
    installments: {
      installmentsCount: number;
      installmentAmount: number;
      firstInstallmentDueDate: string;
    };
  }) {
    return request<CreateDebtResponse>("/api/debts", {
      method: "POST",
      bodyJson: payload
    });
  },
  deleteDebt(debtId: string) {
    return request<void>(`/api/debts/${debtId}`, {
      method: "DELETE"
    });
  },
  getDebtDetail(debtId: string) {
    return request<GetDebtDetailResponse>(`/api/debts/${debtId}`);
  },
  updateDebt(debtId: string, payload: {
    description: string;
    totalAmount: number;
    installmentAmount: number;
    createdAt: string;
  }) {
    return request<{ debtId: string }>(`/api/debts/${debtId}`, {
      method: "PUT",
      bodyJson: payload
    });
  },
  payInstallment(installmentId: string, payload: { paymentDate: string }) {
    return request<void>(`/api/installments/${installmentId}/pay`, {
      method: "PATCH",
      bodyJson: payload
    });
  },
  getUnpaidInstallmentsByMonth(payload: { debtorId: string; year: number; month: number }) {
    const params = new URLSearchParams({
      debtorId: payload.debtorId,
      year: String(payload.year),
      month: String(payload.month)
    });
    return request<GetUnpaidInstallmentsByMonthResponse>(`/api/installments/unpaid?${params.toString()}`);
  },
  grantDebtorAccess(debtorId: string, payload?: { password?: string }) {
    return request<DebtorAccessResponse>(`/api/admin/debtors/${debtorId}/access/grant`, {
      method: "POST",
      bodyJson: payload
    });
  },
  resetDebtorPassword(debtorId: string, payload?: { password?: string }) {
    return request<DebtorAccessResponse>(`/api/admin/debtors/${debtorId}/access/password`, {
      method: "POST",
      bodyJson: payload
    });
  },
  revokeDebtorAccess(debtorId: string) {
    return request<DebtorAccessResponse>(`/api/admin/debtors/${debtorId}/access/revoke`, {
      method: "POST"
    });
  }
};
