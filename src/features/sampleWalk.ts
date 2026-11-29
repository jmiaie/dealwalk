import { savePhotoBlob, sampleRoomPhoto } from "../data/photos.ts";
import type { WalkRepository } from "../data/repository.ts";

export async function createSampleWalk(repo: WalkRepository, uid: string): Promise<string> {
  const property = await repo.createProperty(uid, {
    displayName: "Sample duplex (fictional)",
    address: "123 Sample Lane, Springfield",
    notes: "Seller Pat Example asked to call 555-013-2291 before the basement.",
  });

  const kitchenId = crypto.randomUUID();
  const bathId = crypto.randomUUID();
  const kitchenBlob = await sampleRoomPhoto(
    "Sample kitchen",
    "Diagram only. The note mentions a water stain under the sink and cracked tile.",
  );
  const bathBlob = await sampleRoomPhoto(
    "Sample hall bath",
    "Diagram only. The note mentions a soft floor by the tub and peeling paint.",
  );
  const kitchenPath = await savePhotoBlob(kitchenId, kitchenBlob);
  const bathPath = await savePhotoBlob(bathId, bathBlob);

  await repo.saveRoom(property.id, {
    id: kitchenId,
    name: "Kitchen",
    note: "Water stain on the cabinet under the sink. Cracked tile by the fridge. Seller Pat Example, 555-013-2291.",
    photoPath: kitchenPath,
  });
  await repo.saveRoom(property.id, {
    id: bathId,
    name: "Hall bath",
    note: "Soft floor by the tub. Cosmetic paint peeling on the ceiling. Owner: Jordan Example.",
    photoPath: bathPath,
  });

  return property.id;
}
