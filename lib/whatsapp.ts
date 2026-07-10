import { formatPrice } from './api';
import { Order } from '@/types';

export function buildWhatsAppText(order: Order): string {
  const subtotal = order.totalAmount - order.locationFee;
  const itemLines = order.items
    .map(i => {
      const meta = [i.size && `Size:${i.size}`, i.color && `Color:${i.color}`].filter(Boolean).join(', ');
      return `• ${i.name}${meta ? ` (${meta})` : ''} ×${i.qty} = ${formatPrice(i.price * i.qty)}`;
    })
    .join('\n');

  return [
    `🛡️ *ORDER — ROLAHS EMPIRE*`,
    `Order #${order.orderNumber}`,
    ``,
    `👤 *Customer*`,
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    order.customerEmail ? `Email: ${order.customerEmail}` : null,
    ``,
    `📦 *Items*`,
    itemLines,
    ``,
    `💰 *Invoice*`,
    `Subtotal: ${formatPrice(subtotal)}`,
    order.locationFee > 0 ? `Delivery (${order.locationName}): ${formatPrice(order.locationFee)}` : null,
    `*TOTAL: ${formatPrice(order.totalAmount)}*`,
    ``,
    `🚚 *Delivery:* ${order.deliveryType.toUpperCase()}`,
    order.customerAddress ? `📍 ${order.customerAddress}` : null,
  ]
    .filter(l => l !== null && l !== '')
    .join('\n');
}
