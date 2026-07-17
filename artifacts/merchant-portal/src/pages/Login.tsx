import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { CBQLogo } from "@/components/ui/CBQLogo";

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
    <div className="min-h-screen flex">
      {/* Left panel – CBQ brand */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{ background: "linear-gradient(160deg, #001f4d 0%, #002855 60%, #C8102E 100%)" }}
      >
        <CBQLogo variant="full" className="w-56" light />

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

      {/* Right panel – login form */}
      <div className="flex-1 flex flex-col justify-center items-center bg-white px-6 py-12">
        {/* Mobile logo */}
        <div className="lg:hidden mb-10">
          <CBQLogo variant="full" className="w-48" />
        </div>

        <div className="w-full max-w-sm space-y-8">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-500 text-sm">Sign in to your merchant account</p>
          </div>

          {/* Form */}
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
                className="h-11 border-gray-300 focus-visible:ring-[#C8102E] focus-visible:border-[#C8102E]"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-11 font-semibold text-white"
              style={{ background: loginMutation.isPending ? "#8B0A1E" : "#C8102E" }}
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

          {/* Footer */}
          <div className="pt-4 border-t border-gray-100 text-center space-y-1">
            <p className="text-xs text-gray-400">Authorized personnel only</p>
            <p className="text-xs text-gray-400">
              Environment:{" "}
              <span className="font-semibold text-[#C8102E]">
                {import.meta.env.PROD ? "PRODUCTION" : "DEVELOPMENT"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
