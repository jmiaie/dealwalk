import type { Property, PropertyDraft, RehabMemo, Room, RoomAnalysis, RoomDraft } from "../domain/types.ts";

export interface WalkRepository {
  listProperties(): Promise<Property[]>;
  createProperty(ownerUid: string, draft: PropertyDraft): Promise<Property>;
  deleteProperty(propertyId: string): Promise<void>;
  listRooms(propertyId: string): Promise<Room[]>;
  saveRoom(propertyId: string, draft: RoomDraft): Promise<Room>;
  saveAnalysis(propertyId: string, roomId: string, analysis: RoomAnalysis): Promise<void>;
  saveMemo(propertyId: string, memo: RehabMemo): Promise<void>;
}
