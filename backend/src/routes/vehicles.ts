import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

const vehicleSchema = z.object({
  registrationNumber: z.string().min(4),
  brand: z.string().min(1),
  model: z.string().min(1),
  color: z.string().min(1),
  vehicleType: z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'EV']),
  ownerName: z.string().min(2),
  ownerPhone: z.string().min(8),
  userId: z.number().int().positive().nullable().optional(),
});

// GET /api/vehicles?q=...
router.get('/', async (req: AuthRequest, res) => {
  const q = req.query.q ? String(req.query.q).trim() : '';
  const isCustomer = req.user!.role === 'CUSTOMER';

  const vehicles = await prisma.vehicle.findMany({
    where: {
      ...(isCustomer ? { userId: req.user!.id } : {}),
      ...(q
        ? {
            OR: [
              { registrationNumber: { contains: q.toUpperCase() } },
              { ownerName: { contains: q } },
              { brand: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      parkingSessions: {
        orderBy: { entryTime: 'desc' },
        take: 5,
        include: { slot: true, payment: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ vehicles });
});

// GET /api/vehicles/lookup/:reg
router.get('/lookup/:reg', async (req, res) => {
  const reg = req.params.reg.toUpperCase().replace(/\s+/g, '');
  const vehicle = await prisma.vehicle.findUnique({
    where: { registrationNumber: reg },
    include: {
      user: { select: { id: true, name: true, email: true } },
      parkingSessions: {
        where: { status: 'ACTIVE' },
        include: { slot: { include: { floor: { include: { area: true } } } } },
      },
    },
  });
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  res.json({ vehicle });
});

// POST /api/vehicles
router.post('/', async (req: AuthRequest, res) => {
  try {
    const data = vehicleSchema.parse(req.body);
    const reg = data.registrationNumber.toUpperCase().replace(/\s+/g, '');
    const existing = await prisma.vehicle.findUnique({ where: { registrationNumber: reg } });
    if (existing) return res.status(409).json({ error: 'Vehicle with this registration number already exists' });

    const assignedUserId = req.user!.role === 'CUSTOMER' ? req.user!.id : data.userId ?? null;

    const vehicle = await prisma.vehicle.create({
      data: {
        ...data,
        registrationNumber: reg,
        userId: assignedUserId,
      },
    });
    res.status(201).json({ vehicle });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(500).json({ error: 'Failed to create vehicle' });
  }
});

// PATCH /api/vehicles/:id
router.patch('/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Vehicle not found' });
    if (req.user!.role === 'CUSTOMER' && existing.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { brand, model, color, vehicleType, ownerName, ownerPhone } = req.body;
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: { brand, model, color, vehicleType, ownerName, ownerPhone },
    });
    res.json({ vehicle });
  } catch {
    res.status(400).json({ error: 'Failed to update vehicle' });
  }
});

// DELETE /api/vehicles/:id
router.delete('/:id', async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      parkingSessions: { where: { status: 'ACTIVE' } },
      bookings: { where: { status: 'CONFIRMED' } },
    },
  });
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  if (req.user!.role === 'CUSTOMER' && vehicle.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (vehicle.parkingSessions.length > 0 || vehicle.bookings.length > 0) {
    return res.status(400).json({ error: 'Cannot delete vehicle with an active session or booking' });
  }

  await prisma.vehicle.delete({ where: { id } });
  res.json({ message: 'Vehicle deleted' });
});

export default router;
