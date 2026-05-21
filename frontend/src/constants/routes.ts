export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  DASHBOARD: "/",
  SETTINGS: "/settings",
  PROPERTY_DETAIL: "/properties/:id",
  NOT_FOUND: "*",
} as const;

export type RouteKey = keyof typeof ROUTES;
