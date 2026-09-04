export const API_URL =
  process.env.NEXT_PUBLIC_SERVER_URL || "/api";

export const getContentType = () => ({
  "Content-Type": "application/json",
});
