import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [_, setLocation] = useLocation();
  const loginMutation = useLogin();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(
      { data: { username, password } },
      {
        onSuccess: async () => {
          await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          await queryClient.refetchQueries({ queryKey: getGetMeQueryKey() });
          setLocation("/");
        },
        onError: (err: any) => {
          toast({
            title: "Login Failed",
            description: err.response?.data?.error || "Invalid credentials",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">

      {/* ── Universal header with official CBQ logo ── */}
      <header className="w-full border-b border-gray-200 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <img
            src="/cbq-logo.jpg"
            alt="Commercial Bank of Qatar"
            className="h-10 object-contain"
          />
          <div className="text-xs text-gray-400 font-medium tracking-wide uppercase">
            Merchant Payment Gateway
          </div>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1">

        {/* Left brand panel */}
        <div
          className="hidden lg:flex lg:w-1/2 flex-col justify-between p-14"
          style={{ background: "linear-gradient(150deg, #2D0018 0%, #6B0033 55%, #A40046 100%)" }}
        >
          {/* White mark + wordmark */}
          <div className="flex items-center gap-4">
            <img
              src="/cbq-logo-white-mark.png"
              alt="Commercial Bank of Qatar"
              className="h-12 w-12 object-contain"
            />
            <div className="flex flex-col leading-snug">
              <span className="text-white font-bold text-base tracking-wide">COMMERCIAL BANK</span>
              <span className="text-white/60 text-xs" style={{ fontFamily: "sans-serif" }}>البنك التجاري</span>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-white text-4xl font-bold leading-tight">
              Merchant Payment<br />Gateway Portal
            </h2>
            <p className="text-white/70 text-lg leading-relaxed">
              Secure, real-time access to your transaction data,
              terminal management, and financial analytics.
            </p>
            <div className="flex gap-3 pt-2">
              {["PCI DSS", "ISO 27001", "256-bit SSL"].map((badge) => (
                <span
                  key={badge}
                  className="text-xs font-semibold px-3 py-1 rounded-full border border-white/30 text-white/80"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>

          <p className="text-white/40 text-xs">
            © {new Date().getFullYear()} Commercial Bank of Qatar Q.P.S.C. All rights reserved.
          </p>
        </div>

        {/* Right login form */}
        <div className="flex-1 flex flex-col justify-center items-center px-6 py-12">
          <div className="w-full max-w-sm space-y-8">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
              <p className="text-gray-500 text-sm">Sign in to your merchant account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700" htmlFor="username">
                  Username
                </label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className="h-11 border-gray-300 focus-visible:ring-[#C8102E] focus-visible:border-[#C8102E]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11 border-gray-300 focus-visible:ring-[#C8102E] focus-visible:border-[#C8102E]"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-11 font-semibold text-white border-0"
                style={{ backgroundColor: "#C8102E" }}
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Authenticating…
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-gray-100 text-center space-y-1">
              <p className="text-xs text-gray-400">Authorized personnel only</p>
              <p className="text-xs text-gray-400">
                Environment:{" "}
                <span className="font-semibold" style={{ color: "#C8102E" }}>
                  {import.meta.env.PROD ? "PRODUCTION" : "DEVELOPMENT"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
