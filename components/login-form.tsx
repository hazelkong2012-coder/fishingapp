"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captchaQuestion, setCaptchaQuestion] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadCaptcha() {
    setCaptchaAnswer("");
    const response = await fetch("/api/auth/captcha", { cache: "no-store" });
    if (!response.ok) {
      setCaptchaQuestion("Failed to load captcha");
      setCaptchaToken("");
      return;
    }
    const data = (await response.json()) as { question: string; token: string };
    setCaptchaQuestion(data.question);
    setCaptchaToken(data.token);
  }

  useEffect(() => {
    void loadCaptcha();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
        captchaToken,
        captchaAnswer,
      }),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Login failed.");
      void loadCaptcha();
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <Card className="mx-auto mt-24 w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-3xl">Login</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <label className="text-base font-semibold">Username</label>
            <Input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter username"
              className="h-11 text-base"
              autoComplete="username"
            />
          </div>
          <div className="grid gap-2">
            <label className="text-base font-semibold">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              className="h-11 text-base"
              autoComplete="current-password"
            />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <label className="text-base font-semibold">Captcha</label>
              <Button type="button" variant="outline" onClick={() => void loadCaptcha()}>
                Refresh
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Input value={captchaQuestion} readOnly className="h-11 text-base" />
              <Input
                value={captchaAnswer}
                onChange={(event) => setCaptchaAnswer(event.target.value)}
                placeholder="Answer"
                className="h-11 text-base"
              />
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={loading} className="h-11 text-base">
            {loading ? "Logging in..." : "Login"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Hint for first-time setup: username: admin, password: admin
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
