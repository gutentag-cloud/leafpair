let current;
export function stopCamera() {
  const session = current;
  current = null;
  session?.controls?.stop();
  session?.stream?.getTracks().forEach((track) => track.stop());
  if (session) {
    session.video.srcObject = null;
    session.video.hidden = true;
  }
}
window.addEventListener("pagehide", stopCamera);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopCamera();
});
export async function startCamera(load, match) {
  stopCamera();
  const video = document.querySelector("#live"),
    p = document.querySelector("#progress");
  const session = (current = { video });
  p.textContent = "Opening the rear camera…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    if (session !== current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    session.stream = stream;
    video.hidden = false;
    video.srcObject = stream;
    await video.play();
    if (!window.ZXingBrowser) await load("scanner.js");
    if (current !== session) return;
    p.textContent = "Hold the entire ISBN barcode horizontally in view.";
    const reader = new ZXingBrowser.BrowserMultiFormatReader();
    const controls = await reader.decodeFromStream(stream, video, (result) => {
      if (!result || current !== session) return;
      const q = result.getText();
      if (
        !/^97[89]\d{10}$/.test(q) ||
        [...q].reduce((a, v, i) => a + Number(v) * (i % 2 ? 3 : 1), 0) % 10
      )
        return;
      stopCamera();
      match(q);
    });
    if (session !== current) controls.stop();
    else session.controls = controls;
  } catch (e) {
    if (session === current) {
      stopCamera();
      p.textContent =
        "Camera unavailable. Allow camera access in Settings and try again, or choose a barcode photo.";
    }
  }
}
