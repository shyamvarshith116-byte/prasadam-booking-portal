"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Landmark, Mail, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { forgotPasswordSchema, otpVerifySchema } from "@/lib/validations";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;
type OtpFormValues = z.infer<typeof otpVerifySchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [pendingEmail, setPendingEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const emailForm = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const otpForm = useForm<OtpFormValues>({
    resolver: zodResolver(otpVerifySchema),
    defaultValues: { email: "", token: "" },
  });

  async function onSendOtp(values: ForgotValues) {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setPendingEmail(values.email);
      otpForm.setValue("email", values.email);
      otpForm.setValue("token", "");
      setStep("otp");
      setCountdown(60);
      toast.success("6-digit reset OTP sent to your email");
    } finally {
      setIsLoading(false);
    }
  }

  async function onVerifyOtp(values: OtpFormValues) {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: values.email,
        token: values.token,
        type: "recovery",
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("OTP verified. Please set your new password.");
      router.push("/reset-password");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResendOtp() {
    if (countdown > 0 || !pendingEmail) return;
    setIsResending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(pendingEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setCountdown(60);
      toast.success("A new 6-digit OTP has been sent to your email");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2.5 text-primary font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Landmark className="h-5 w-5" />
            </span>
            <span className="font-serif text-2xl tracking-tight">Prasadam Portal</span>
          </Link>
        </div>

        <Card>
          {step === "email" ? (
            <>
              <CardHeader>
                <CardTitle>Reset Password</CardTitle>
                <CardDescription>
                  Enter your registered email to receive a 6-digit reset OTP
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={emailForm.handleSubmit(onSendOtp)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        className="pl-9"
                        {...emailForm.register("email")}
                      />
                    </div>
                    {emailForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {emailForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" isLoading={isLoading}>
                    {isLoading ? "Sending OTP..." : "Send Reset OTP"}
                  </Button>
                  <div className="text-center text-sm">
                    <Link href="/login" className="text-primary hover:underline">
                      Back to Sign In
                    </Link>
                  </div>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Verify Reset OTP
                </CardTitle>
                <CardDescription>
                  Enter the 6-digit code sent to{" "}
                  <span className="font-medium text-foreground">{pendingEmail}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="token">6-Digit OTP</Label>
                    <Input
                      id="token"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      className="text-center text-lg tracking-[0.4em] font-semibold"
                      {...otpForm.register("token")}
                    />
                    {otpForm.formState.errors.token && (
                      <p className="text-xs text-destructive">
                        {otpForm.formState.errors.token.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" isLoading={isLoading}>
                    {isLoading ? "Verifying OTP..." : "Verify OTP & Continue"}
                  </Button>
                </form>

                <div className="mt-4 flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={countdown > 0 || isResending}
                    onClick={handleResendOtp}
                    className="font-medium text-primary hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                  >
                    {isResending
                      ? "Sending..."
                      : countdown > 0
                        ? `Resend OTP in ${countdown}s`
                        : "Resend OTP"}
                  </button>
                </div>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
