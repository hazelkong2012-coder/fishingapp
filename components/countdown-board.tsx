"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogoutButton } from "@/components/logout-button";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { OrderSummary } from "@/lib/types";

function getRemainingSeconds(endTime: string, now: number) {
  return Math.floor((new Date(endTime).getTime() - now) / 1000);
}

export function CountdownBoard() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    const response = await fetch("/api/orders?status=active", {
      cache: "no-store",
    });
    if (!response.ok) {
      return;
    }
    const data = (await response.json()) as OrderSummary[];
    setOrders(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOrders();
    const timer = window.setInterval(() => {
      void loadOrders();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  useEffect(() => {
    setNow(Date.now());
    const tick = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      return getRemainingSeconds(a.endTime, now) - getRemainingSeconds(b.endTime, now);
    });
  }, [orders, now]);

  return (
    <div className="mx-auto min-h-screen max-w-7xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-4xl font-bold tracking-tight">Countdown Board</h1>
        <div className="flex gap-3">
          <LogoutButton />
          <Button asChild variant="outline">
            <Link href="/">Dashboard</Link>
          </Button>
          <Button asChild>
            <Link href="/orders/new">Create Order</Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-lg">Loading...</p>
      ) : sortedOrders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-xl text-muted-foreground">
            No active orders.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {sortedOrders.map((order) => {
            const seconds = getRemainingSeconds(order.endTime, now);
            const isUrgent = seconds <= 300;

            return (
              <Card key={order.id} className={isUrgent ? "border-destructive" : ""}>
                <CardHeader>
                  <CardTitle className="text-2xl">Order #{order.id}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2">
                  <p className={`text-5xl font-black ${isUrgent ? "text-destructive" : ""}`}>
                    {formatDuration(seconds)}
                  </p>
                  <p className="text-base">Phone: {order.phone || "-"}</p>
                  <p className="text-base">{order.anonymousName || "-"}</p>
                  <p className="text-base">Start: {formatDateTime(order.startTime)}</p>
                  <p className="text-base">End: {formatDateTime(order.endTime)}</p>
                  <div className="pt-2">
                    <Button asChild variant="secondary" className="w-full">
                      <Link href={`/orders/${order.id}`}>Open Order</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
