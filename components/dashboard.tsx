"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LogoutButton } from "@/components/logout-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDateTime, formatDuration } from "@/lib/format";
import type { OrderSummary } from "@/lib/types";

function getRemainingSeconds(endTime: string, now: number) {
  return Math.floor((new Date(endTime).getTime() - now) / 1000);
}

export function Dashboard() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [searchPhone, setSearchPhone] = useState("");
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    const query = searchPhone
      ? `?status=active&phone=${encodeURIComponent(searchPhone)}`
      : "?status=active";
    const response = await fetch(`/api/orders${query}`, { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const data = (await response.json()) as OrderSummary[];
    setOrders(data);
    setLoading(false);
  }, [searchPhone]);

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
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-3xl">Fishing / Prawn Dashboard</CardTitle>
          <div className="flex gap-3">
            <LogoutButton />
            <Button asChild variant="outline" className="text-lg">
              <Link href="/countdown">Countdown Board</Link>
            </Button>
            <Button asChild className="text-lg">
              <Link href="/orders/new">Create Order</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Input
            value={searchPhone}
            onChange={(event) => setSearchPhone(event.target.value)}
            placeholder="Search phone number"
            className="max-w-sm text-base"
          />
          <Button variant="outline" onClick={() => setSearchPhone("")}>
            Clear
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Order List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-lg">Loading...</p>
          ) : sortedOrders.length === 0 ? (
            <p className="text-lg text-muted-foreground">No active orders.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-base">Customer</TableHead>
                  <TableHead className="text-base">Time left</TableHead>
                  <TableHead className="text-base">Start</TableHead>
                  <TableHead className="text-base">End</TableHead>
                  <TableHead className="text-base">Current Total</TableHead>
                  <TableHead className="text-base text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedOrders.map((order) => {
                  const seconds = getRemainingSeconds(order.endTime, now);
                  const isUrgent = seconds <= 300;
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="text-base">
                        <p className="text-lg font-semibold">
                          {order.phone || "No phone"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {order.anonymousName || "-"}
                        </p>
                      </TableCell>
                      <TableCell
                        className={`text-xl font-bold ${isUrgent ? "text-destructive" : ""}`}
                      >
                        {formatDuration(seconds)}
                      </TableCell>
                      <TableCell className="text-base">
                        {formatDateTime(order.startTime)}
                      </TableCell>
                      <TableCell className="text-base">
                        {formatDateTime(order.endTime)}
                      </TableCell>
                      <TableCell className="text-lg font-semibold">
                        {formatCurrency(order.currentTotal)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="secondary">
                          <Link href={`/orders/${order.id}`}>Open</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
