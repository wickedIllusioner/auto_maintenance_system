export const API_URL =
  process.env.NEXT_PUBLIC_SERVER_URL || "http://217.71.129.139:4222/api";

export const getContentType = () => ({
  "Content-Type": "application/json",
});
