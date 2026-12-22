import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ParkEase database...');

  // Clear existing data in dependency order
  await prisma.payment.deleteMany();
  await prisma.parkingSession.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.staffActivityLog.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.parkingSlot.deleteMany();
  await prisma.parkingFloor.deleteMany();
  await prisma.parkingArea.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const staffHash = await bcrypt.hash('Staff@123', 10);
  const customerHash = await bcrypt.hash('Customer@123', 10);

  // 1. Users: 1 Admin, 2 Staff, 5 Customers
  const admin = await prisma.user.create({
    data: {
      name: 'Aarav Sharma (Admin)',
      email: 'admin@parkease.local',
      phone: '9876543210',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const staff1 = await prisma.user.create({
    data: {
      name: 'Rohan Verma',
      email: 'staff1@parkease.local',
      phone: '9876543211',
      passwordHash: staffHash,
      role: 'STAFF',
    },
  });

  const staff2 = await prisma.user.create({
    data: {
      name: 'Priya Nair',
      email: 'staff2@parkease.local',
      phone: '9876543212',
      passwordHash: staffHash,
      role: 'STAFF',
    },
  });

  const customerData = [
    { name: 'Vikram Patel', email: 'customer1@parkease.local', phone: '9811111101' },
    { name: 'Ananya Gupta', email: 'customer2@parkease.local', phone: '9811111102' },
    { name: 'Kabir Mehta', email: 'customer3@parkease.local', phone: '9811111103' },
    { name: 'Sneha Reddy', email: 'customer4@parkease.local', phone: '9811111104' },
    { name: 'Aditya Joshi', email: 'customer5@parkease.local', phone: '9811111105' },
  ];

  const customers = [];
  for (const c of customerData) {
    customers.push(
      await prisma.user.create({
        data: {
          ...c,
          passwordHash: customerHash,
          role: 'CUSTOMER',
        },
      })
    );
  }

  // 2. Pricing Rules
  await prisma.pricingRule.createMany({
    data: [
      { vehicleType: 'TWO_WHEELER', hourlyRate: 20, dailyRate: 150, gracePeriodMins: 15 },
      { vehicleType: 'FOUR_WHEELER', hourlyRate: 40, dailyRate: 300, gracePeriodMins: 15 },
      { vehicleType: 'EV', hourlyRate: 30, dailyRate: 220, gracePeriodMins: 15 },
    ],
  });

  // 3. Parking Areas & Floors
  const mainArea = await prisma.parkingArea.create({
    data: {
      name: 'Main Campus Plaza',
      description: 'Primary multi-level parking near Main Gate',
      address: 'Block A, Campus Road',
    },
  });

  const annexArea = await prisma.parkingArea.create({
    data: {
      name: 'Tech Park Annex',
      description: 'EV & Visitor parking near Auditorium',
      address: 'Block B, Innovation Lane',
    },
  });

  const floorG = await prisma.parkingFloor.create({
    data: { name: 'Ground Floor', floorNumber: 0, areaId: mainArea.id },
  });

  const floor1 = await prisma.parkingFloor.create({
    data: { name: 'First Floor', floorNumber: 1, areaId: mainArea.id },
  });

  const floorAnnexG = await prisma.parkingFloor.create({
    data: { name: 'Annex Ground', floorNumber: 0, areaId: annexArea.id },
  });

  // 4. 30 Parking Slots (10 per floor)
  const slots = [];
  // Ground Floor: 10 Two Wheeler
  for (let i = 1; i <= 10; i++) {
    slots.push(
      await prisma.parkingSlot.create({
        data: {
          slotNumber: `G-2W-${String(i).padStart(2, '0')}`,
          category: 'TWO_WHEELER',
          status: i <= 2 ? 'OCCUPIED' : i === 3 ? 'RESERVED' : i === 10 ? 'MAINTENANCE' : 'AVAILABLE',
          floorId: floorG.id,
        },
      })
    );
  }

  // First Floor: 10 Four Wheeler
  for (let i = 1; i <= 10; i++) {
    slots.push(
      await prisma.parkingSlot.create({
        data: {
          slotNumber: `F1-4W-${String(i).padStart(2, '0')}`,
          category: 'FOUR_WHEELER',
          status: i <= 2 ? 'OCCUPIED' : i === 3 ? 'RESERVED' : 'AVAILABLE',
          floorId: floor1.id,
        },
      })
    );
  }

  // Annex Ground: 6 EV + 4 Four Wheeler
  for (let i = 1; i <= 6; i++) {
    slots.push(
      await prisma.parkingSlot.create({
        data: {
          slotNumber: `AX-EV-${String(i).padStart(2, '0')}`,
          category: 'EV',
          status: i === 1 ? 'OCCUPIED' : 'AVAILABLE',
          floorId: floorAnnexG.id,
        },
      })
    );
  }
  for (let i = 1; i <= 4; i++) {
    slots.push(
      await prisma.parkingSlot.create({
        data: {
          slotNumber: `AX-4W-${String(i).padStart(2, '0')}`,
          category: 'FOUR_WHEELER',
          status: 'AVAILABLE',
          floorId: floorAnnexG.id,
        },
      })
    );
  }

  // 5. 15 Vehicles
  const vehicleSpecs = [
    { reg: 'MH12AB1234', brand: 'Honda', model: 'Activa 6G', color: 'White', type: 'TWO_WHEELER', cIdx: 0 },
    { reg: 'MH12CD5678', brand: 'Hyundai', model: 'Creta', color: 'Silver', type: 'FOUR_WHEELER', cIdx: 0 },
    { reg: 'MH14EF9012', brand: 'Tata', model: 'Nexon EV', color: 'Teal', type: 'EV', cIdx: 0 },
    { reg: 'DL01GH3456', brand: 'Royal Enfield', model: 'Classic 350', color: 'Black', type: 'TWO_WHEELER', cIdx: 1 },
    { reg: 'DL01IJ7890', brand: 'Maruti', model: 'Swift', color: 'Red', type: 'FOUR_WHEELER', cIdx: 1 },
    { reg: 'KA05KL1122', brand: 'Ather', model: '450X', color: 'Grey', type: 'EV', cIdx: 1 },
    { reg: 'KA05MN3344', brand: 'TVS', model: 'Jupiter', color: 'Blue', type: 'TWO_WHEELER', cIdx: 2 },
    { reg: 'KA05OP5566', brand: 'Kia', model: 'Seltos', color: 'White', type: 'FOUR_WHEELER', cIdx: 2 },
    { reg: 'TN09QR7788', brand: 'MG', model: 'ZS EV', color: 'White', type: 'EV', cIdx: 2 },
    { reg: 'TN09ST9900', brand: 'Yamaha', model: 'FZ-S', color: 'Matte Blue', type: 'TWO_WHEELER', cIdx: 3 },
    { reg: 'GJ01UV1357', brand: 'Honda', model: 'City', color: 'Brown', type: 'FOUR_WHEELER', cIdx: 3 },
    { reg: 'GJ01WX2468', brand: 'Bajaj', model: 'Pulsar 150', color: 'Black', type: 'TWO_WHEELER', cIdx: 3 },
    { reg: 'UP16YZ3690', brand: 'Mahindra', model: 'XUV700', color: 'Navy', type: 'FOUR_WHEELER', cIdx: 4 },
    { reg: 'UP16AA4812', brand: 'Ola', model: 'S1 Pro', color: 'Coral', type: 'EV', cIdx: 4 },
    { reg: 'UP16BB5924', brand: 'Suzuki', model: 'Access 125', color: 'Grey', type: 'TWO_WHEELER', cIdx: 4 },
  ];

  const vehicles = [];
  for (const v of vehicleSpecs) {
    const owner = customers[v.cIdx];
    vehicles.push(
      await prisma.vehicle.create({
        data: {
          registrationNumber: v.reg,
          brand: v.brand,
          model: v.model,
          color: v.color,
          vehicleType: v.type,
          ownerName: owner.name,
          ownerPhone: owner.phone || '9800000000',
          userId: owner.id,
        },
      })
    );
  }

  // 6. Active Parking Sessions (matching the 5 OCCUPIED slots)
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

  const occupiedSlots = slots.filter((s) => s.status === 'OCCUPIED');
  const activeVehicles = [vehicles[0], vehicles[3], vehicles[1], vehicles[4], vehicles[2]];

  for (let i = 0; i < occupiedSlots.length; i++) {
    await prisma.parkingSession.create({
      data: {
        ticketCode: `PKT-ACT-${1001 + i}`,
        vehicleId: activeVehicles[i].id,
        slotId: occupiedSlots[i].id,
        staffId: i % 2 === 0 ? staff1.id : staff2.id,
        entryTime: hoursAgo(i + 1.5),
        status: 'ACTIVE',
      },
    });
  }

  // 7. Completed Parking Sessions + Payments (for today & past days so charts have real data)
  const availableSlots = slots.filter((s) => s.status === 'AVAILABLE');
  const completedConfigs = [
    { vIdx: 6, sIdx: 0, entryH: 6, exitH: 3, amount: 60, method: 'UPI' },
    { vIdx: 7, sIdx: 1, entryH: 8, exitH: 4, amount: 160, method: 'CARD' },
    { vIdx: 8, sIdx: 2, entryH: 5, exitH: 2, amount: 90, method: 'CASH' },
    { vIdx: 9, sIdx: 3, entryH: 28, exitH: 25, amount: 60, method: 'UPI' },
    { vIdx: 10, sIdx: 4, entryH: 30, exitH: 24, amount: 240, method: 'CARD' },
    { vIdx: 11, sIdx: 5, entryH: 52, exitH: 49, amount: 60, method: 'CASH' },
    { vIdx: 12, sIdx: 6, entryH: 76, exitH: 70, amount: 240, method: 'UPI' },
  ];

  for (let i = 0; i < completedConfigs.length; i++) {
    const cfg = completedConfigs[i];
    const entry = hoursAgo(cfg.entryH);
    const exit = hoursAgo(cfg.exitH);
    const durationMin = Math.round((exit.getTime() - entry.getTime()) / 60000);

    const session = await prisma.parkingSession.create({
      data: {
        ticketCode: `PKT-CMP-${2001 + i}`,
        vehicleId: vehicles[cfg.vIdx].id,
        slotId: availableSlots[cfg.sIdx % availableSlots.length].id,
        staffId: staff1.id,
        entryTime: entry,
        exitTime: exit,
        durationMin,
        totalAmount: cfg.amount,
        status: 'COMPLETED',
      },
    });

    await prisma.payment.create({
      data: {
        receiptNumber: `RCP-${3001 + i}`,
        sessionId: session.id,
        amount: cfg.amount,
        method: cfg.method,
        status: 'PAID',
        paidAt: exit,
      },
    });
  }

  // 8. Sample Bookings (for RESERVED slots + past bookings)
  const reservedSlots = slots.filter((s) => s.status === 'RESERVED');
  const hoursFromNow = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000);

  if (reservedSlots[0]) {
    await prisma.booking.create({
      data: {
        bookingCode: 'BKG-5001',
        userId: customers[3].id,
        vehicleId: vehicles[9].id,
        slotId: reservedSlots[0].id,
        startTime: hoursFromNow(1),
        endTime: hoursFromNow(4),
        status: 'CONFIRMED',
        totalAmount: 60,
      },
    });
  }

  if (reservedSlots[1]) {
    await prisma.booking.create({
      data: {
        bookingCode: 'BKG-5002',
        userId: customers[4].id,
        vehicleId: vehicles[12].id,
        slotId: reservedSlots[1].id,
        startTime: hoursFromNow(2),
        endTime: hoursFromNow(6),
        status: 'CONFIRMED',
        totalAmount: 160,
      },
    });
  }

  // 9. Notifications & Staff Activity Logs
  await prisma.notification.create({
    data: {
      userId: customers[0].id,
      title: 'Welcome to ParkEase',
      message: 'Your account is active. You can book slots and download receipts anytime.',
    },
  });

  await prisma.staffActivityLog.createMany({
    data: [
      { staffId: staff1.id, action: 'VEHICLE_ENTRY', details: 'Checked in MH12AB1234 at G-2W-01' },
      { staffId: staff2.id, action: 'VEHICLE_ENTRY', details: 'Checked in DL01GH3456 at G-2W-02' },
      { staffId: staff1.id, action: 'VEHICLE_EXIT', details: 'Checked out KA05MN3344, collected ₹60 via UPI' },
      { staffId: admin.id, action: 'SYSTEM_INIT', details: 'Initialized ParkEase demo data' },
    ],
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
