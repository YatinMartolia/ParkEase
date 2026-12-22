import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { calculateParkingBill } from '../utils/pricing';

const router = Router();
router.use(authenticate);

const bookingSchema = z.object({
  vehicleId: z.number().int().positive(),
  slotId: z.number().int().positive(),
  startTime: z.string(),
  endTime: z.string(),
});

// GET /api/bookings
router.get('/', async (req: AuthRequest, res) => {
  const isCustomer = req.user!.role === 'CUSTOMER';
  const bookings = await prisma.booking.findMany({
    where: isCustomer ? { userId: req.user!.id } : {},
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      vehicle: true,
      slot: { include: { floor: { include: { area: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ bookings });
});

// POST /api/bookings
router.post('/', async (req: AuthRequest, res) => {
  try {
    const data = bookingSchema.parse(req.body);
    const start = new Date(data.startTime);
    const end = new Date(data.endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const booking = await prisma.$transaction(async (tx) => {
      const slot = await tx.parkingSlot.findUnique({
        where: { id: data.slotId },
        include: { parkingSessions: { where: { status: 'ACTIVE' } } },
      });
      if (!slot || slot.status === 'MAINTENANCE' || slot.status === 'OCCUPIED' || slot.parkingSessions.length > 0) {
        throw new Error('SLOT_UNAVAILABLE');
      }

      // Check overlapping confirmed bookings for this slot
      const overlap = await tx.booking.findFirst({
        where: {
          slotId: data.slotId,
          status: 'CONFIRMED',
          AND: [{ startTime: { lt: end } }, { endTime: { gt: start } }],
        },
      });
      if (overlap) {
        throw new Error('SLOT_OVERLAP');
      }

      const vehicle = await tx.vehicle.findUnique({ where: { id: data.vehicleId } });
      if (!vehicle) throw new Error('VEHICLE_NOT_FOUND');
      if (req.user!.role === 'CUSTOMER' && vehicle.userId !== req.user!.id) {
        throw new Error('FORBIDDEN');
      }

      const rule = await tx.pricingRule.findUnique({
        where: { vehicleType: vehicle.vehicleType },
      });
      const pricing = rule || { hourlyRate: 30, dailyRate: 250, gracePeriodMins: 0 };
      const breakdown = calculateParkingBill(start, end, { ...pricing, gracePeriodMins: 0 });

      const bookingCode = `BKG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      const created = await tx.booking.create({
        data: {
          bookingCode,
          userId: req.user!.id,
          vehicleId: data.vehicleId,
          slotId: data.slotId,
          startTime: start,
          endTime: end,
          status: 'CONFIRMED',
          totalAmount: breakdown.totalAmount,
        },
        include: {
          vehicle: true,
          slot: { include: { floor: { include: { area: true } } } },
        },
      });

      if (slot.status === 'AVAILABLE') {
        await tx.parkingSlot.update({
          where: { id: data.slotId },
          data: { status: 'RESERVED' },
        });
      }

      return created;
    });

    res.status(201).json({ booking });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    if (err.message === 'SLOT_OVERLAP') {
      return res.status(409).json({ error: 'Slot is already booked for the selected time range' });
    }
    if (err.message === 'SLOT_UNAVAILABLE') {
      return res.status(400).json({ error: 'Slot is unavailable or under maintenance' });
    }
    if (err.message === 'VEHICLE_NOT_FOUND') {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    if (err.message === 'FORBIDDEN') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// PATCH /api/bookings/:id/cancel
router.patch('/:id/cancel', async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  if (req.user!.role === 'CUSTOMER' && booking.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (booking.status !== 'CONFIRMED') {
    return res.status(400).json({ error: 'Only confirmed bookings can be cancelled' });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    const slot = await tx.parkingSlot.findUnique({
      where: { id: booking.slotId },
      include: { parkingSessions: { where: { status: 'ACTIVE' } } },
    });
    if (slot && slot.status === 'RESERVED' && slot.parkingSessions.length === 0) {
      const remainingBookings = await tx.booking.count({
        where: { slotId: booking.slotId, status: 'CONFIRMED' },
      });
      if (remainingBookings === 0) {
        await tx.parkingSlot.update({
          where: { id: booking.slotId },
          data: { status: 'AVAILABLE' },
        });
      }
    }
    return b;
  });

  res.json({ booking: updated });
});

export default router;
