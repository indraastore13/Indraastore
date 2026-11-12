export type Status = 'pending' | 'process' | 'done' | 'cancel';
export interface Order {
  id: string; code: string; user: string; uid: string; serviceId: number; service: string; price: number;
  status: Status; date: string; ingame: string; note: string; createdAtMs: number;
}
export interface OrderItemInput { serviceId: number; service: string; price: number; }
