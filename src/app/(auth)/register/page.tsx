"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Landmark, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { otpVerifySchema, registerSchema } from "@/lib/validations";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type RegisterFormValues = z.infer<typeof registerSchema>;
type OtpFormValues = z.infer<typeof otpVerifySchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<"register" | "otp">("register");
  const [pendingEmail, setPendingEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const otpForm = useForm<OtpFormValues>({
    resolver: zodResolver(otpVerifySchema),
    defaultValues: { email: "", token: "" },
  });

  async function onRegisterSubmit(values: RegisterFormValues) {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            full_name: values.fullName,
            phone: values.phone,
            role: "customer",
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setPendingEmail(values.email);
      otpForm.setValue("email", values.email);
      setStep("otp");
      setCountdown(60);
      toast.success("6-digit verification OTP sent to your email");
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
        type: "signup",
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Email verified! Welcome to Prasadam Portal.");
      window.location.assign("/dashboard");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResendOtp() {
    if (countdown > 0 || !pendingEmail) return;
    setIsResending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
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
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 text-primary font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Landmark className="h-5 w-5" />
            </span>
            <span className="font-serif text-2xl tracking-tight">Prasadam Portal</span>
          </Link>
          <p className="text-sm text-muted-foreground">
            Create your devotee account with email OTP verification
          </p>
        </div>

        <Card>
          {step === "register" ? (
            <>
              <CardHeader>
                <CardTitle>Create Account</CardTitle>
                <CardDescription>
                  We will send a 6-digit OTP to verify your email address
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="fullName"
                        placeholder="Arjun Sharma"
                        className="pl-9"
                        {...registerForm.register("fullName")}
                      />
                    </div>
                    {registerForm.formState.errors.fullName && (
                      <p className="text-xs text-destructive">
                        {registerForm.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        className="pl-9"
                        {...registerForm.register("email")}
                      />
                    </div>
                    {registerForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {registerForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+91 9876543210"
                        className="pl-9"
                        {...registerForm.register("phone")}
                      />
                    </div>
                    {registerForm.formState.errors.phone && (
                      <p className="text-xs text-destructive">
                        {registerForm.formState.errors.phone.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Minimum 8 characters"
                        className="pl-9"
                        {...registerForm.register("password")}
                      />
                    </div>
                    {registerForm.formState.errors.password && (
                      <p className="text-xs text-destructive">
                        {registerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" isLoading={isLoading}>
                    {isLoading ? "Sending OTP..." : "Register & Send OTP"}
                  </Button>
                </form>

                <div className="mt-5 text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link href="/login" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Verify Email OTP
                </CardTitle>
                <CardDescription>
                  Enter the 6-digit code sent to <span className="font-medium text-foreground">{pendingEmail}</span>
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
                    {isLoading ? "Verifying OTP..." : "Verify & Complete Registration"}
                  </Button>
                </form>

                <div className="mt-4 flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setStep("register")}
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
