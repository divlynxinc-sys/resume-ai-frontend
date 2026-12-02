import api from "@/lib/api";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  credits_remaining: number;
  onboarding_completed?: boolean;
  has_password?: boolean;
  google_linked?: boolean;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  location?: string;
  linkedin_url?: string;
  portfolio_url?: string;
}

export interface ChangePasswordPayload {
  old_password: string;
  new_password: string;
  confirm_password: string;
}

export const profileService = {
  getMe: () => api.get<UserProfile>("/profile/me"),
  completeOnboarding: () => api.post<UserProfile>("/profile/onboarding/complete"),
  updateMe: (data: UpdateProfilePayload) => api.patch<UserProfile>("/profile/me", data),
  // The server ends every older session and returns a fresh one for this device.
  changePassword: async (data: ChangePasswordPayload) => {
    const tokens = await api.post<{ access_token?: string; refresh_token?: string }>("/profile/change-password", data);
    // An API from before this change returns no tokens.
    if (tokens.access_token && tokens.refresh_token) {
      localStorage.setItem("accessToken", tokens.access_token);
      localStorage.setItem("refreshToken", tokens.refresh_token);
    }
  },
  syncFromResume: (resumeId: number) =>
    api.post<UserProfile>(`/profile/sync-from-resume/${resumeId}`),
};
