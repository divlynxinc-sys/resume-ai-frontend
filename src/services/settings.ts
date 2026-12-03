import api, { apiRequest, BASE_URL } from "@/lib/api";

export interface UserPreferences {
  theme: string;
  email_notifications: boolean;
  two_factor_enabled: boolean;
}

export interface AccountSummary {
  current_plan: string | null;
  credits_remaining: number;
}

/** Proof of ownership required to delete an account. */
export type DeleteAccountProof = { password?: string; google_credential?: string };

export const settingsService = {
  getPreferences: () => api.get<UserPreferences>("/settings/preferences"),

  updatePreferences: (data: Partial<UserPreferences>) =>
    api.patch<UserPreferences>("/settings/preferences", data),

  getAccountSummary: () => api.get<AccountSummary>("/settings/account/summary"),

  exportData: async () => {
    const token = localStorage.getItem("accessToken");
    const res = await fetch(
      `${BASE_URL}/settings/account/export`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
    if (!res.ok) throw new Error("Export failed");
    return res.blob();
  },

  deleteAccount: (proof: DeleteAccountProof) =>
    apiRequest<void>("/settings/account", { method: "DELETE", body: JSON.stringify(proof) }),
};
