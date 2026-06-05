export const API_URL =
  process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5000";

export const getContentType = () => ({
  "Content-Type": "application/json",
});
