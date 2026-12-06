import { Notification } from '../models/Notification.js';

export async function createNotification({
  recipient,
  type,
  title,
  message,
  booking = null,
  trackingNumber = '',
}) {
  return Notification.create({
    recipient,
    type,
    title,
    message,
    booking,
    trackingNumber,
    read: false,
  });
}
