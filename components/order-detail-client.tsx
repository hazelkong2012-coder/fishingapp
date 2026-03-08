"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { durationOptions } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatDuration } from "@/lib/format";
import type { DrinkMenuItem, OrderSummary } from "@/lib/types";
import { LogoutButton } from "@/components/logout-button";

type Props = {
  orderId: number;
};

function getDisplayName(order: OrderSummary) {
  return order.phone || order.anonymousName || "No phone";
}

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

export function OrderDetailClient({ orderId }: Props) {
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [drinks, setDrinks] = useState<DrinkMenuItem[]>([]);
  const [now, setNow] = useState(0);
  const [extendMinutes, setExtendMinutes] = useState("30");
  const [extending, setExtending] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [selectedDrink, setSelectedDrink] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [adding, setAdding] = useState(false);
  const [deletingDrinkId, setDeletingDrinkId] = useState<number | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async () => {
    const response = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const data = (await response.json()) as OrderSummary;
    setOrder(data);
  }, [orderId]);

  const loadDrinks = useCallback(async () => {
    const response = await fetch("/api/drinks", { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const data = (await response.json()) as DrinkMenuItem[];
    setDrinks(data);
    if (data.length > 0) {
      setSelectedDrink((previous) => previous || String(data[0].id));
    }
  }, []);

  useEffect(() => {
    void loadOrder();
    void loadDrinks();
    const refresh = window.setInterval(() => {
      void loadOrder();
    }, 5000);
    return () => window.clearInterval(refresh);
  }, [loadDrinks, loadOrder]);

  useEffect(() => {
    setNow(Date.now());
    const tick = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  const leftSeconds = useMemo(() => {
    if (!order) {
      return 0;
    }
    return Math.floor((new Date(order.endTime).getTime() - now) / 1000);
  }, [order, now]);

  async function onAddDrink() {
    if (!selectedDrink) {
      setError("Please choose a drink.");
      return;
    }

    setAdding(true);
    setError("");
    const response = await fetch(`/api/orders/${orderId}/drinks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        drinkId: Number(selectedDrink),
        quantity: Number(quantity),
      }),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Failed to add drink.");
      setAdding(false);
      return;
    }

    const updated = (await response.json()) as OrderSummary;
    setOrder(updated);
    setOpen(false);
    setQuantity("1");
    setAdding(false);
  }

  async function onCheckout() {
    setCheckingOut(true);
    setError("");
    const response = await fetch(`/api/orders/${orderId}/checkout`, {
      method: "POST",
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Checkout failed.");
      setCheckingOut(false);
      return;
    }

    const updated = (await response.json()) as OrderSummary;
    setOrder(updated);
    setCheckingOut(false);
  }

  async function onDeleteDrink(drinkItemId: number) {
    const confirmed = window.confirm("Delete this drink item?");
    if (!confirmed) {
      return;
    }

    setDeletingDrinkId(drinkItemId);
    setError("");
    const response = await fetch(
      `/api/orders/${orderId}/drinks/${drinkItemId}`,
      { method: "DELETE" },
    );

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Failed to delete drink item.");
      setDeletingDrinkId(null);
      return;
    }

    const updated = (await response.json()) as OrderSummary;
    setOrder(updated);
    setDeletingDrinkId(null);
  }

  async function onExtendTime() {
    setExtending(true);
    setError("");
    const response = await fetch(`/api/orders/${orderId}/extend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        minutes: Number(extendMinutes),
      }),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Failed to extend time.");
      setExtending(false);
      return;
    }

    const updated = (await response.json()) as OrderSummary;
    setOrder(updated);
    setExtendOpen(false);
    setExtending(false);
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <p className="text-lg">Loading order...</p>
      </div>
    );
  }

  const isActive = order.status === "active";
  const isUrgent = leftSeconds <= 300;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-3xl">Order #{order.id}</CardTitle>
          <div className="flex gap-3">
            <LogoutButton />
            {isActive ? (
              <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
                <DialogTrigger asChild>
                  <Button>Extend Time</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Extend Time</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-2">
                    <span className="text-sm font-medium">Extension</span>
                    <Select value={extendMinutes} onValueChange={setExtendMinutes}>
                      <SelectTrigger className="w-full">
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
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setExtendOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={onExtendTime} disabled={extending}>
                      {extending ? "Extending..." : "Confirm"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/">Back to Dashboard</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 text-lg">
          <p>
            Customer: <span className="font-semibold">{getDisplayName(order)}</span>
          </p>
          <p>Start: {formatDateTime(order.startTime)}</p>
          <p>End: {formatDateTime(order.endTime)}</p>
          {isActive ? (
            <p className={isUrgent ? "font-bold text-destructive" : "font-bold"}>
              Time left: {formatDuration(leftSeconds)}
            </p>
          ) : null}
          <p>
            Status:{" "}
            <span
              className={`font-semibold capitalize ${order.status === "completed" ? "text-emerald-700" : ""}`}
            >
              {order.status}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-2xl">Drink Orders</CardTitle>
          {isActive ? (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive">Add Drink</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Drink</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <span className="text-sm font-medium">Drink</span>
                    <Select value={selectedDrink} onValueChange={setSelectedDrink}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select drink" />
                      </SelectTrigger>
                      <SelectContent>
                        {drinks.map((drink) => (
                          <SelectItem key={drink.id} value={String(drink.id)}>
                            {drink.name} - {formatCurrency(drink.price)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <span className="text-sm font-medium">Quantity</span>
                    <Input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={onAddDrink} disabled={adding}>
                    {adding ? "Adding..." : "Add"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : null}
        </CardHeader>
        <CardContent>
          {order.drinks.length === 0 ? (
            <p className="text-base text-muted-foreground">No drinks added.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Drink</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.drinks.map((drink) => (
                  <TableRow key={drink.id}>
                    <TableCell>{drink.name}</TableCell>
                    <TableCell>{formatCurrency(drink.price)}</TableCell>
                    <TableCell>{drink.quantity}</TableCell>
                    <TableCell>{formatCurrency(drink.total)}</TableCell>
                    <TableCell className="text-right">
                      {isActive ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={deletingDrinkId === drink.id}
                          onClick={() => void onDeleteDrink(drink.id)}
                        >
                          {deletingDrinkId === drink.id ? "Deleting..." : "Delete"}
                        </Button>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Checkout</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-lg">
          <p>Phone: {order.phone || "-"}</p>
          <p>Fishing: {formatCurrency(order.fishingFee)}</p>
          <p>Drinks: {formatCurrency(order.drinkTotal)}</p>
          <p className="text-2xl font-bold">Total: {formatCurrency(order.currentTotal)}</p>
          <p>Payment method: Cash only</p>
          {isActive ? (
            <Button onClick={onCheckout} disabled={checkingOut} className="mt-3 w-fit">
              {checkingOut ? "Processing..." : "Checkout"}
            </Button>
          ) : (
            <p className="font-semibold text-emerald-700">Order completed.</p>
          )}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
