import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

const areaSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  address: z.string().optional(),
});

const floorSchema = z.object({
  name: z.string().min(1),
  floorNumber: z.number().int(),
  areaId: z.number().int().positive(),
});

const slotSchema = z.object({
  slotNumber: z.string().min(1),
  category: z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'EV']),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']).optional(),
  floorId: z.number().int().positive(),
});

// GET /api/parking/layout (All areas -> floors -> slots)
router.get('/layout', async (req, res) => {
  const { category, status } = req.query;
  const areas = await prisma.parkingArea.findMany({
    include: {
      floors: {
        orderBy: { floorNumber: 'asc' },
        include: {
          slots: {
            where: {
              ...(category ? { category: String(category) } : {}),
              ...(status ? { status: String(status) } : {}),
            },
            orderBy: { slotNumber: 'asc' },
            include: {
              parkingSessions: {
                where: { status: 'ACTIVE' },
                include: { vehicle: true },
                take: 1,
              },
            },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  });
  res.json({ areas });
});

// POST /api/parking/areas
router.post('/areas', authorize('ADMIN'), async (req, res) => {
  try {
    const data = areaSchema.parse(req.body);
    const area = await prisma.parkingArea.create({ data });
    res.status(201).json({ area });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(400).json({ error: 'Area already exists or invalid data' });
  }
});

// POST /api/parking/floors
router.post('/floors', authorize('ADMIN'), async (req, res) => {
  try {
    const data = floorSchema.parse(req.body);
    const floor = await prisma.parkingFloor.create({ data });
    res.status(201).json({ floor });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(400).json({ error: 'Floor number already exists in this area' });
  }
});

// POST /api/parking/slots
router.post('/slots', authorize('ADMIN'), async (req, res) => {
  try {
    const data = slotSchema.parse(req.body);
    const slot = await prisma.parkingSlot.create({
      data: {
        slotNumber: data.slotNumber.toUpperCase(),
        category: data.category,
        status: data.status || 'AVAILABLE',
        floorId: data.floorId,
      },
    });
    res.status(201).json({ slot });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(400).json({ error: 'Slot number already exists on this floor' });
  }
});

// PATCH /api/parking/slots/:id
router.patch('/slots/:id', authorize('ADMIN', 'STAFF'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid slot id' });
    }
    const data = slotSchema.omit({ floorId: true }).partial().parse(req.body);
    const slot = await prisma.parkingSlot.update({
      where: { id },
      data: {
        ...(data.slotNumber ? { slotNumber: data.slotNumber.toUpperCase() } : {}),
        ...(data.category ? { category: data.category } : {}),
        ...(data.status ? { status: data.status } : {}),
      },
    });
    res.json({ slot });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(400).json({ error: 'Failed to update slot' });
  }
});

// DELETE /api/parking/slots/:id (only if not OCCUPIED and no active sessions/bookings)
router.delete('/slots/:id', authorize('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const slot = await prisma.parkingSlot.findUnique({
    where: { id },
    include: {
      parkingSessions: { where: { status: 'ACTIVE' } },
      bookings: { where: { status: 'CONFIRMED' } },
    },
  });
  if (!slot) return res.status(404).json({ error: 'Slot not found' });
  if (slot.status === 'OCCUPIED' || slot.parkingSessions.length > 0 || slot.bookings.length > 0) {
    return res.status(400).json({ error: 'Cannot delete slot with active session or booking' });
  }

  await prisma.parkingSlot.delete({ where: { id } });
  res.json({ message: 'Slot deleted' });
});

export default router;
