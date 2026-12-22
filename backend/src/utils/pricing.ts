export interface PricingRuleInput {
  hourlyRate: number;
  dailyRate: number;
  gracePeriodMins: number;
}

export interface BillBreakdown {
  durationMin: number;
  billableMins: number;
  days: number;
  hours: number;
  hourlyRate: number;
  dailyRate: number;
  gracePeriodMins: number;
  totalAmount: number;
  isGracePeriod: boolean;
}

export function calculateParkingBill(
  entryTime: Date,
  exitTime: Date,
  rule: PricingRuleInput
): BillBreakdown {
  const diffMs = Math.max(0, exitTime.getTime() - entryTime.getTime());
  const durationMin = Math.max(1, Math.ceil(diffMs / 60000));

  if (durationMin <= rule.gracePeriodMins) {
    return {
      durationMin,
      billableMins: 0,
      days: 0,
      hours: 0,
      hourlyRate: rule.hourlyRate,
      dailyRate: rule.dailyRate,
      gracePeriodMins: rule.gracePeriodMins,
      totalAmount: 0,
      isGracePeriod: true,
    };
  }

  const totalHours = Math.ceil(durationMin / 60);
  const days = Math.floor(totalHours / 24);
  const remainingHours = totalHours % 24;

  // Cap remaining hours charge at dailyRate if it exceeds dailyRate
  const remainingCharge = Math.min(remainingHours * rule.hourlyRate, rule.dailyRate);
  const totalAmount = days * rule.dailyRate + remainingCharge;

  return {
    durationMin,
    billableMins: durationMin,
    days,
    hours: remainingHours,
    hourlyRate: rule.hourlyRate,
    dailyRate: rule.dailyRate,
    gracePeriodMins: rule.gracePeriodMins,
    totalAmount,
    isGracePeriod: false,
  };
}
