import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /api/dashboard/admin
router.get('/admin', authorize('ADMIN', 'STAFF'), async (_req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfChart = new Date(startOfToday);
  startOfChart.setDate(startOfChart.getDate() - 6);

  const [
    totalSlots,
    availableSlots,
    occupiedSlots,
    reservedSlots,
    maintenanceSlots,
    totalVehicles,
    activeSessions,
    todayPayments,
    recentEntries,
    recentExits,
    recentBookings,
    paymentsLast7Days,
  ] = await Promise.all([
    prisma.parkingSlot.count(),
    prisma.parkingSlot.count({ where: { status: 'AVAILABLE' } }),
    prisma.parkingSlot.count({ where: { status: 'OCCUPIED' } }),
    prisma.parkingSlot.count({ where: { status: 'RESERVED' } }),
    prisma.parkingSlot.count({ where: { status: 'MAINTENANCE' } }),
    prisma.vehicle.count(),
    prisma.parkingSession.count({ where: { status: 'ACTIVE' } }),
    prisma.payment.aggregate({
      where: { paidAt: { gte: startOfToday }, status: 'PAID' },
      _sum: { amount: true },
    }),
    prisma.parkingSession.findMany({
      take: 5,
      orderBy: { entryTime: 'desc' },
      include: { vehicle: true, slot: { include: { floor: { include: { area: true } } } } },
    }),
    prisma.parkingSession.findMany({
      where: { status: 'COMPLETED' },
      take: 5,
      orderBy: { exitTime: 'desc' },
      include: { vehicle: true, slot: true, payment: true },
    }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } }, vehicle: true, slot: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: startOfChart },
        status: 'PAID',
      },
      orderBy: { paidAt: 'asc' },
    }),
  ]);

  // Group payments by local calendar day for revenue chart
  const localDateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const revenueByDayMap = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    revenueByDayMap.set(localDateKey(d), 0);
  }
  for (const p of paymentsLast7Days) {
    const key = localDateKey(p.paidAt);
    if (revenueByDayMap.has(key)) {
      revenueByDayMap.set(key, (revenueByDayMap.get(key) || 0) + p.amount);
    }
  }

  const revenueChart = Array.from(revenueByDayMap.entries()).map(([date, revenue]) => ({
    date: date.slice(5), // MM-DD
    revenue,
  }));

  const occupancyChart = [
    { name: 'Available', value: availableSlots, color: '#16a68f' },
    { name: 'Occupied', value: occupiedSlots, color: '#ef4444' },
    { name: 'Reserved', value: reservedSlots, color: '#f59e0b' },
    { name: 'Maintenance', value: maintenanceSlots, color: '#a8a29e' },
  ];

  res.json({
    stats: {
      totalSlots,
      availableSlots,
      occupiedSlots,
      reservedSlots,
      maintenanceSlots,
      totalVehicles,
      activeSessions,
      todayRevenue: todayPayments._sum.amount || 0,
    },
    revenueChart,
    occupancyChart,
    recentEntries,
    recentExits,
    recentBookings,
  });
});

// GET /api/dashboard/customer
router.get('/customer', authorize('CUSTOMER'), async (req: AuthRequest, res) => {
  const userId = req.user!.id;

  const [vehicles, activeSessions, bookings, payments, availableSlots] = await Promise.all([
    prisma.vehicle.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.parkingSession.findMany({
      where: { status: 'ACTIVE', vehicle: { userId } },
      include: { vehicle: true, slot: { include: { floor: { include: { area: true } } } } },
    }),
    prisma.booking.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { vehicle: true, slot: { include: { floor: { include: { area: true } } } } },
    }),
    prisma.payment.findMany({
      where: { session: { vehicle: { userId } } },
      orderBy: { paidAt: 'desc' },
      include: { session: { include: { vehicle: true, slot: true } } },
    }),
    prisma.parkingSlot.count({ where: { status: 'AVAILABLE' } }),
  ]);

  res.json({
    vehicles,
    activeSessions,
    bookings,
    payments,
    availableSlotsCount: availableSlots,
  });
});

export default router;
