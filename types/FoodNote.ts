type FoodNote = {
  id: string;
  when: number; // epoch ms
  name: string; // e.g., "Spaghetti"
  carbs: number; // grams
  preBG?: number; // mg/dL
  postBG?: number; // mg/dL
  reaction?: 'spike' | 'stable' | 'low' | 'unknown';
  note?: string;
};

export default FoodNote;
