
// Modifier and Add-on Types
export interface ModifierOption {
  name: string;
  price: number;
}

export interface ModifierGroup {
  name: string;           // e.g., "Toast Spread", "Size"
  required: boolean;      // Must select one?
  multiSelect: boolean;   // Can select multiple?
  options: ModifierOption[];
}

export interface AddOn {
  name: string;
  price: number;
}

export interface SelectedModifier {
  groupName: string;
  selections: ModifierOption[];
}

export interface CartItem {
  name: string;
  quantity: number;
  price: number;
  gst_percent?: number;
  imageUrl?: string;
  selectedModifiers?: SelectedModifier[];
  selectedAddOns?: AddOn[];
}

