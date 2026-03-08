"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { durationOptions } from "@/lib/constants";
import type { OrderSummary } from "@/lib/types";

function formatDurationOption(minutes: number) {
  if (minutes < 60) {
    return `${minutes} minutes`;
  }

  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} hour${hours > 1 ? "s" : ""}`;
  }

  return `${minutes / 60} hours`;
}

export function CreateOrderForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [anonymousName, setAnonymousName] = useState("");
  const [duration, setDuration] = useState("30");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phone,
        anonymousName,
        duration: Number(duration),
      }),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Failed to create order.");
      setSubmitting(false);
      return;
    }

    const order = (await response.json()) as OrderSummary;
    router.push(`/orders/${order.id}`);
    router.refresh();
  }

  return (
    <Card className="mx-auto mt-8 w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="text-3xl">Create Order</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-5">
          <div className="grid gap-2">
            <label className="text-lg font-semibold">Phone number</label>
            <Input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0123456789"
              className="h-11 text-base"
            />
          </div>

          <div className="grid gap-2">
            <label className="text-lg font-semibold">Anonymous name (optional)</label>
            <Input
              value={anonymousName}
              onChange={(event) => setAnonymousName(event.target.value)}
              placeholder="Anonymous"
              className="h-11 text-base"
            />
          </div>

          <div className="grid gap-2">
            <label className="text-lg font-semibold">Duration</label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger className="h-11 w-full text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {durationOptions.map((minutes) => (
                  <SelectItem key={minutes} value={String(minutes)}>
                    {formatDurationOption(minutes)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error ? <p className="text-base text-destructive">{error}</p> : null}

          <div className="flex gap-3">
            <Button type="submit" disabled={submitting} className="h-11 text-base">
              {submitting ? "Creating..." : "Create Order"}
            </Button>
            <Button type="button" variant="outline" className="h-11 text-base" onClick={() => router.push("/")}>
              Back
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
