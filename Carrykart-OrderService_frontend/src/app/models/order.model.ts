export interface Order {
  orderId?: number;
  productName: string;
  quantity: number;
  price: number;
  orderStatus: string;
}