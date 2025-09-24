import AlertSettings from "./AlertSettings";

type NavigationTabParamList = {
  Inventory: {};
  AddItem: {};
  Food: {};
  AddFood: {};
  Settings: {
    settings: AlertSettings;
    // onUpdate: (s: AlertSettings) => void;
  };
};

export default NavigationTabParamList;
