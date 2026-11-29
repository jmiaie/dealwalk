import { useEffect, useState } from "react";
import { subscribeDeviceProgress } from "../firebase/ai.ts";
import { deviceStatusCopy, readDeviceAvailability, type DeviceModelStatus } from "../features/deviceAvailability.ts";

export function ModelStatus() {
  const [status, setStatus] = useState<DeviceModelStatus>("checking");
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const apply = (next: DeviceModelStatus) => {
      if (!cancelled) {
        setStatus(next);
      }
    };
    void readDeviceAvailability().then(apply);
    const timer = window.setInterval(() => {
      void readDeviceAvailability().then(apply);
    }, 4000);
    const unsubscribe = subscribeDeviceProgress((fraction) => {
      if (cancelled || fraction === null) {
        return;
      }
      setProgress(fraction);
      if (fraction < 1) {
        setStatus("downloading");
      } else {
        setStatus("available");
      }
    });
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      unsubscribe();
    };
  }, []);

  const percent = status === "downloading" && progress !== null ? Math.round(progress * 100) : null;

  return (
    <section className="model-status" aria-live="polite">
      <p className="eyebrow">On-device model</p>
      <p>{deviceStatusCopy(status, progress)}</p>
      {percent !== null ? (
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span style={{ width: `${percent}%` }} />
        </div>
      ) : null}
    </section>
  );
}
