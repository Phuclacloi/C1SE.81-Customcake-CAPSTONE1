export interface SpongeTierSpec {
  tierNumber: number;
  panDiameterCm: number;
  layersCount: number;
  flavor: string;
  panGeometry: string;
  formulaNote: string;
  targetHeightCm: number;
}

export type KitchenTaskStatus = "WAITING" | "IN_OVEN" | "READY_FOR_DECOR";

export interface KitchenTask {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  dueTime: string;
  targetHandover: string;
  cakeTitle: string;
  tiers: SpongeTierSpec[];
  customerNote?: string;
  letteringText?: string;
  frontDeskNote?: string;
  status: KitchenTaskStatus;
  ovenChamber?: string;
  ovenStartTime?: string;
  ovenTotalSeconds: number;
  ovenRemainingSeconds: number;
  cooledTime?: string;
  blueprintImageUrl?: string;
  hasTierSupportStructure?: boolean;
}
