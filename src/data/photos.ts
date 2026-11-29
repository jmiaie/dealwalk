const DB_NAME = "dealwalk-photos";
const STORE = "photos";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open photo storage."));
  });
}

export function photoKey(roomId: string): string {
  return `idb:${roomId}`;
}

export async function savePhotoBlob(roomId: string, blob: Blob): Promise<string> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, roomId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save that photo."));
  });
  db.close();
  return photoKey(roomId);
}

export async function loadPhotoBlob(photoPath: string): Promise<Blob | null> {
  if (!photoPath.startsWith("idb:")) {
    return null;
  }
  const roomId = photoPath.slice(4);
  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(roomId);
    request.onsuccess = () => {
      const result = request.result as Blob | undefined;
      resolve(result ?? null);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not load that photo."));
  });
  db.close();
  return blob;
}

export async function deletePhotoBlob(roomId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(roomId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not delete that photo."));
  });
  db.close();
}

export async function prepareRoomPhoto(file: File): Promise<Blob> {
  const first = await compressToJpeg(file, 1024, 0.72);
  if (first.size <= 900_000) {
    return first;
  }
  return compressToJpeg(file, 768, 0.62);
}

async function compressToJpeg(file: File, maxEdge: number, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Could not read that photo.");
    }
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", quality);
    });
    if (!blob) {
      throw new Error("Could not prepare that photo.");
    }
    return blob;
  } finally {
    bitmap.close();
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Could not read that file."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read that file."));
    reader.readAsDataURL(blob);
  });
  const comma = dataUrl.indexOf(",");
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

export async function sampleRoomPhoto(title: string, detail: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 640;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not draw the sample photo.");
  }
  context.fillStyle = "#efe6d6";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#1f4d3a";
  context.lineWidth = 8;
  context.strokeRect(48, 48, 864, 544);
  context.fillStyle = "#d7c4a3";
  context.fillRect(80, 360, 800, 180);
  context.fillStyle = "#9a3b24";
  context.fillRect(120, 250, 180, 28);
  context.fillStyle = "#1c1915";
  context.font = "600 42px Georgia, serif";
  context.fillText(title, 90, 140);
  context.font = "28px Georgia, serif";
  wrapText(context, detail, 90, 200, 760, 40);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.85);
  });
  if (!blob) {
    throw new Error("Could not create the sample photo.");
  }
  return blob;
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(" ");
  let line = "";
  let cursor = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth) {
      context.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) {
    context.fillText(line, x, cursor);
  }
}
