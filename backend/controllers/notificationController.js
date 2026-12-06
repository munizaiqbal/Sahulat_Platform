import { Notification } from '../models/Notification.js';

export async function listNotifications(req, res, next) {
  try {
    const since = typeof req.query.since === 'string' ? req.query.since.trim() : '';
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));

    const query = { recipient: req.user._id };
    if (since) {
      const parsed = new Date(since);
      if (!Number.isNaN(parsed.getTime())) {
        query.createdAt = { $gt: parsed };
      }
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ recipient: req.user._id, read: false }),
    ]);

    return res.json({
      success: true,
      notifications,
      unreadCount,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { read: true } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    return res.json({ success: true, notification: updated, unreadCount });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    return res.json({ success: true, unreadCount: 0 });
  } catch (err) {
    return next(err);
  }
}
