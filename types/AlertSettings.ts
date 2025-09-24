type AlertSettings = {
  minPerDay: number; // enforce >= this many per day while low (0/1)
  maxPerDay: number; // cap alerts per day [1..4]
  dailyReminderEnabled: boolean; // if true, ensure minPerDay
  backgroundEnabled: boolean; // run background task for reminders
};

export default AlertSettings;
