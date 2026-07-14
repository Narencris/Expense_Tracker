export type Transaction = {
  id: number;
  category: number;
  category_name?: string;
  type: "income" | "expense";
  amount: string;
  transaction_date: string;
  description: string;
  notes?: string;
  is_recurring?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type Category = {
  id: number;
  name: string;
  kind: "income" | "expense";
  color: string;
  is_default: boolean;
  is_archived: boolean;
};

export type Recommendation = {
  id: number;
  title: string;
  description: string;
  action_type: string;
  suggested_amount: string;
  priority: number;
  is_completed: boolean;
};

export type SavingsPlan = {
  id: number;
  month: string;
  available_savings: string;
  target_amount: string;
  recommended_amount: string;
  status: "draft" | "active" | "achieved" | "missed";
  generated_at: string;
  recommendations: Recommendation[];
};

export type UserProfile = {
  currency: string;
  timezone: string;
  monthly_savings_target: string;
  onboarding_complete: boolean;
};

export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  is_staff?: boolean;
  is_superuser?: boolean;
  profile: UserProfile;
};

export type DashboardSummary = {
  month: string;
  income: string;
  expenses: string;
  savings: string;
  savings_rate: number;
  categories: { category__name: string; category__color: string; amount: string }[];
};
