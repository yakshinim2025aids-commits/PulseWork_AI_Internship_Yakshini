const e = import.meta.env;

export const env = {
  appName: e.VITE_APP_NAME || "PulseWorks AI",
  appEnv: e.VITE_APP_ENV || "development",
  version: e.VITE_APP_VERSION || "0.0.0",
  apiBaseUrl: e.DEV ? "/api" : e.VITE_API_BASE_URL || "/api",
  bannerMessage: e.VITE_BANNER_MESSAGE || "",
};