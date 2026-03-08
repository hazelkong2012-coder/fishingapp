export type OrderStatus = "active" | "completed";

export type OrderDrinkItem = {
  id: number;
  drinkId: number;
  name: string;
  price: number;
  quantity: number;
  total: number;
};

export type OrderSummary = {
  id: number;
  phone: string | null;
  anonymousName: string | null;
  duration: number;
  startTime: string;
  endTime: string;
  status: OrderStatus;
  createdAt: string;
  drinkTotal: number;
  fishingFee: number;
  currentTotal: number;
  drinks: OrderDrinkItem[];
};

export type DrinkMenuItem = {
  id: number;
  name: string;
  price: number;
};
