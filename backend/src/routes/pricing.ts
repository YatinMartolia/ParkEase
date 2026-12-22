import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

const vehicleTypeSchema = z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'EV']);

const pricingSchema = z.object({
  hourlyRate: z.number().min(0),
  dailyRate: z.number().min(0),
  gracePeriodMins: z.number().int().min(0),
});

// GET /api/pricing
router.get('/', async (_req, res) => {
  const rules = await prisma.pricingRule.findMany({ orderBy: { id: 'asc' } });
  res.json({ rules });
});

// PUT /api/pricing/:vehicleType
router.put('/:vehicleType', authorize('ADMIN'), async (req, res) => {
  try {
    const vehicleType = vehicleTypeSchema.parse(req.params.vehicleType.toUpperCase());
    const data = pricingSchema.parse(req.body);
    const rule = await prisma.pricingRule.upsert({
      where: { vehicleType },
      update: data,
      create: { vehicleType, ...data },
    });
    res.json({ rule });
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    res.status(500).json({ error: 'Failed to update pricing rule' });
  }
});

export default router;
