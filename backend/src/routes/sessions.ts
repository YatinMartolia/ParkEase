import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { calculateParkingBill } from '../utils/pricing';

const router = Router();
router.use(authenticate);

const entrySchema = z.object({
  vehicleId: z.number().int().positive(),
  slotId: z.number().int().positive(),
  notes: z.string().optional(),
});

const exitSchema = z.object({
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD']),
});

// GET /api/sessions?status=ACTIVE|COMPLETED
router.get('/', authorize('ADMIN', 'STAFF'), async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const sessions = await prisma.parkingSession.findMany({
    where: status ? { status } : {},
    include: {
      vehicle: true,
      slot: { include: { floor: { include: { area: true } } } },
      staff: { select: { id: true, name: true } },
      payment: true,
    },
    orderBy: { entryTime: 'desc' },
    take: 100,
  });
  res.json({ sessions });
});

// POST /api/sessions/entry
router.post('/entry', authorize('ADMIN', 'STAFF'), async (req: AuthRequest, res) => {
  try {
    const { vehicleId, slotId, notes } = entrySchema.parse(req.body);

    const session = await prisma.$transaction(async (tx) => {
      const existingActive = await tx.parkingSession.findFirst({
        where: { vehicleId, status: 'ACTIVE' },
      });
      if (existingActive) {
        throw new Error('VEHICLE_ALREADY_PARKED');
      }

      const slot = await tx.parkingSlot.findUnique({ where: { id: slotId } });
      if (!slot) throw new Error('SLOT_NOT_FOUND');
      if (slot.status !== 'AVAILABLE' && slot.status !== 'RESERVED') {
        throw new Error('SLOT_NOT_AVAILABLE');
      }

      const ticketCode = `PKT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      const created = await tx.parkingSession.create({
        data: {
          ticketCode,
          vehicleId,
          slotId,
          staffId: req.user!.id,
          status: 'ACTIVE',
          notes: notes || null,
        },
        include: {
          vehicle: true,
          slot: { include: { floor: { include: { area: true } } } },
        },
      });

      await tx.parkingSlot.update({
        where: { id: slotId },
        data: { status: 'OCCUPIED' },
      });

      await tx.staffActivityLog.create({
        data: {
          staffId: req.user!.id,
          action: 'VEHICLE_ENTRY',
          details: `Checked in ${created.vehicle.registrationNumber} at ${created.slot.slotNumber}`,
        },
      });

      return created;
    });

    res.status(201).json({ session });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    if (err.message === 'VEHICLE_ALREADY_PARKED') {
      return res.status(400).json({ error: 'Vehicle already has an active parking session' });
    }
    if (err.message === 'SLOT_NOT_FOUND') {
      return res.status(404).json({ error: 'Slot not found' });
    }
    if (err.message === 'SLOT_NOT_AVAILABLE') {
      return res.status(400).json({ error: 'Selected parking slot is not available' });
    }
    res.status(500).json({ error: 'Failed to record vehicle entry' });
  }
});

// GET /api/sessions/:id/preview-bill
router.get('/:id/preview-bill', authorize('ADMIN', 'STAFF'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid session id' });
  }
  const session = await prisma.parkingSession.findUnique({
    where: { id },
    include: { vehicle: true, slot: { include: { floor: { include: { area: true } } } } },
  });
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const rule = await prisma.pricingRule.findUnique({
    where: { vehicleType: session.vehicle.vehicleType },
  });

  const pricing = rule || { hourlyRate: 30, dailyRate: 250, gracePeriodMins: 15 };
  const exitTime = session.exitTime || new Date();
  const breakdown = calculateParkingBill(session.entryTime, exitTime, pricing);

  res.json({ session, breakdown });
});

// POST /api/sessions/:id/exit
router.post('/:id/exit', authorize('ADMIN', 'STAFF'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid session id' });
    }
    const { paymentMethod } = exitSchema.parse(req.body);

    const result = await prisma.$transaction(async (tx) => {
      const session = await tx.parkingSession.findUnique({
        where: { id },
        include: { vehicle: true, slot: true },
      });
      if (!session) throw new Error('SESSION_NOT_FOUND');
      if (session.status !== 'ACTIVE') throw new Error('SESSION_ALREADY_CLOSED');

      const rule = await tx.pricingRule.findUnique({
        where: { vehicleType: session.vehicle.vehicleType },
      });
      const pricing = rule || { hourlyRate: 30, dailyRate: 250, gracePeriodMins: 15 };
      const exitTime = new Date();
      const breakdown = calculateParkingBill(session.entryTime, exitTime, pricing);

      const updatedSession = await tx.parkingSession.update({
        where: { id },
        data: {
          exitTime,
          durationMin: breakdown.durationMin,
          totalAmount: breakdown.totalAmount,
          status: 'COMPLETED',
        },
        include: {
          vehicle: true,
          slot: { include: { floor: { include: { area: true } } } },
        },
      });

      const receiptNumber = `RCP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
      const payment = await tx.payment.create({
        data: {
          receiptNumber,
          sessionId: id,
          amount: breakdown.totalAmount,
          method: paymentMethod,
          status: 'PAID',
          paidAt: exitTime,
        },
      });

      const confirmedBookings = await tx.booking.count({
        where: { slotId: session.slotId, status: 'CONFIRMED' },
      });
      await tx.parkingSlot.update({
        where: { id: session.slotId },
        data: { status: confirmedBookings > 0 ? 'RESERVED' : 'AVAILABLE' },
      });

      await tx.staffActivityLog.create({
        data: {
          staffId: req.user!.id,
          action: 'VEHICLE_EXIT',
          details: `Checked out ${session.vehicle.registrationNumber}, collected ₹${breakdown.totalAmount} via ${paymentMethod}`,
        },
      });

      return { session: updatedSession, payment, breakdown };
    });

    res.json(result);
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    if (err.message === 'SESSION_NOT_FOUND') return res.status(404).json({ error: 'Session not found' });
    if (err.message === 'SESSION_ALREADY_CLOSED') return res.status(400).json({ error: 'Session already completed' });
    res.status(500).json({ error: 'Failed to process vehicle exit' });
  }
});

export default router;
