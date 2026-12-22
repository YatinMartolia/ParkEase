import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

// GET /api/reports/summary
router.get('/summary', async (_req, res) => {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [dailyRev, weeklyRev, monthlyRev, payments, sessions, bookings, staffLogs] = await Promise.all([
    prisma.payment.aggregate({
      where: { paidAt: { gte: startOfDay }, status: 'PAID' },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.payment.aggregate({
      where: { paidAt: { gte: startOfWeek }, status: 'PAID' },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.payment.aggregate({
      where: { paidAt: { gte: startOfMonth }, status: 'PAID' },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.payment.findMany({
      orderBy: { paidAt: 'desc' },
      take: 50,
      include: { session: { include: { vehicle: true, slot: true } } },
    }),
    prisma.parkingSession.findMany({
      orderBy: { entryTime: 'desc' },
      take: 50,
      include: { vehicle: true, slot: true, payment: true },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { user: { select: { name: true, email: true } }, vehicle: true, slot: true },
    }),
    prisma.staffActivityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { staff: { select: { name: true, email: true, role: true } } },
    }),
  ]);

  res.json({
    revenue: {
      daily: { amount: dailyRev._sum.amount || 0, count: dailyRev._count },
      weekly: { amount: weeklyRev._sum.amount || 0, count: weeklyRev._count },
      monthly: { amount: monthlyRev._sum.amount || 0, count: monthlyRev._count },
    },
    payments,
    sessions,
    bookings,
    staffLogs,
  });
});

// GET /api/reports/export/csv
router.get('/export/csv', async (_req, res) => {
  const payments = await prisma.payment.findMany({
    orderBy: { paidAt: 'desc' },
    include: { session: { include: { vehicle: true, slot: true } } },
  });

  const headers = [
    'Receipt Number',
    'Ticket Code',
    'Registration Number',
    'Vehicle Type',
    'Slot',
    'Amount (INR)',
    'Method',
    'Paid At',
  ];

  const rows = payments.map((p) => [
    p.receiptNumber,
    p.session.ticketCode,
    p.session.vehicle.registrationNumber,
    p.session.vehicle.vehicleType,
    p.session.slot.slotNumber,
    p.amount.toFixed(2),
    p.method,
    p.paidAt.toISOString(),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="parkease-revenue-report.csv"');
  res.send(csv);
});

export default router;
