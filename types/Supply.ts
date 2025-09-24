type Supply = {
  id: string;
  name: string; // e.g., "Dexcom G7 Sensors"
  qty: number; // on-hand quantity (items or boxes — your choice)
  minQty: number; // alert threshold
  unit?: string; // optional label, e.g., "sensors", "boxes"
  note?: string;
  lastAlertAt?: number; // epoch ms when last low-stock alert fired
  // Rate limiting state
  alertsToday?: number; // count of alerts fired today
  alertDayKey?: string; // YYYY-MM-DD of last alert counter update
};

export default Supply;
