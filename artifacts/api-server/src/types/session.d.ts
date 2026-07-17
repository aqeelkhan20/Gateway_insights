import "express-session";

declare module "express-session" {
  interface SessionData {
    userId: string;
    role: "merchant" | "backoffice";
    merchantId?: string;
  }
}
