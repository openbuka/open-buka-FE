export type SupplyPartner = {
  id: string;
  kind: "resale" | "supplier";
  name: string;
  contactName: string;
  phone: string;
  email: string;
  notes: string;
  archived: boolean;
  version: number;
};

export type StockItem = {
  id: string;
  kind: "resale" | "ingredient" | "supply";
  name: string;
  unit: string;
  onHand: number;
  reorderLevel: number;
  version: number;
};

export type StockMovement = {
  id: string;
  itemId: string;
  itemName: string;
  unit: string;
  kind: "opening" | "received" | "used" | "waste" | "sold";
  quantity: number;
  partnerId: string | null;
  partnerName: string | null;
  note: string;
  createdAt: string;
};

export type OutletSupplies = {
  partners: SupplyPartner[];
  items: StockItem[];
  movements: StockMovement[];
};

type EditTarget = { id?: string; version?: number };
export type SupplyChange =
  | ({
      type: "partner";
      details: Omit<SupplyPartner, "id" | "version" | "archived">;
    } & EditTarget)
  | { type: "archive"; id: string; version: number; archived: boolean }
  | ({
      type: "item";
      details: Omit<StockItem, "id" | "version" | "onHand">;
      openingQuantity: number;
    } & EditTarget)
  | {
      type: "movement";
      requestId: string;
      itemId: string;
      kind: Exclude<StockMovement["kind"], "opening">;
      quantity: number;
      partnerId: string | null;
      note: string;
    };

export type SupplyResult = { ok: true } | { ok: false; error: string };
