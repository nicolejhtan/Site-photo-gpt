import React, { useRef, useState, useEffect } from "react";

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export default function CameraCapture({ onCapture }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facingMode, setFacingMode] = useState("environment");
  const [loadingCamera, setLoadingCamera] = useState(false);
  const [geo, setGeo] = useState({ lat: null, lon: null, permission: null });
  const [form, setForm] = useState({
    project: "",
    locationName: "",
    notes: "",
    tags: ""
  });

  useEffect(() => {
    startCamera();
    if ("geolocation" in navigator) {
      navigator.permissions?.query?.({ name: "geolocation" }).then((perm) => {
        setGeo((g) => ({ ...g, permission: perm.state }));
      }).catch(()=>{});
      navigator.geolocation.getCurrentPosition(
        (pos) => setGeo((g) => ({ ...g, lat: pos.coords.latitude, lon: pos.coords.longitude, permission: "granted" })),
        (err) => setGeo((g) => ({ ...g, permission: "denied" })),
        { enableHighAccuracy: true, maximumAge: 60_000 }
      );
    }
    return stopCamera;
  }, []);

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera API not supported in this browser.");
      return;
    }
    setLoadingCamera(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (err) {
      console.error(err);
      alert("Could not access camera: " + err.message);
    } finally {
      setLoadingCamera(false);
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
  }

  async function capture() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    const canvas = canvasRef.current;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, w, h);
    const dataURL = canvas.toDataURL("image/jpeg", 0.9);

    let lat = geo.lat, lon = geo.lon;
    if ("geolocation" in navigator) {
      try {
        const pos = await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, maximumAge: 10_000, timeout: 5000 })
        );
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } catch (e) {
      }
    }

    const photo = {
      id: uid(),
      timestamp: new Date().toISOString(),
      project: form.project,
      locationName: form.locationName,
      notes: form.notes,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      latitude: lat,
      longitude: lon,
      dataURL
    };

    onCapture(photo);

    setForm(prev => ({ ...prev, locationName: "", notes: "", tags: "" }));
  }

  function toggleFacing() {
    setFacingMode((m) => (m === "environment" ? "user" : "environment"));
    stopCamera();
    setTimeout(() => startCamera(), 300);
  }

  return (
    <section className="camera-section">
      <div className="video-wrap">
        <video ref={videoRef} autoPlay playsInline muted className="video-preview" />
        <canvas ref={canvasRef} style={{ display: "none" }} />
        {loadingCamera && <div className="overlay">Loading camera…</div>}
      </div>

      <div className="form-row">
        <label>
          Project
          <input value={form.project} onChange={(e)=>setForm({...form,project:e.target.value})} placeholder="Project name / ID"/>
        </label>

        <label>
          Location name
          <input value={form.locationName} onChange={(e)=>setForm({...form,locationName:e.target.value})} placeholder="e.g., North trench" />
        </label>

        <label>
          Tags (comma separated)
          <input value={form.tags} onChange={(e)=>setForm({...form,tags:e.target.value})} placeholder="concrete, pipe, as-built" />
        </label>

        <label>
          Notes
          <input value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})} placeholder="short note" />
        </label>
      </div>

      <div className="controls-row">
        <button onClick={capture}>Capture & Save</button>
        <button onClick={toggleFacing}>Toggle Camera</button>
        <button onClick={() => {
          if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
              (pos)=> setGeo((g)=>({ ...g, lat: pos.coords.latitude, lon: pos.coords.longitude, permission: "granted" })),
              (err)=> setGeo((g)=>({ ...g, permission: "denied" })),
              { enableHighAccuracy: true }
            );
          } else {
            alert("Geolocation not supported.");
          }
        }}>{geo.permission === "granted" ? `GPS: ${geo.lat?.toFixed(5)}, ${geo.lon?.toFixed(5)}` : "Request GPS"}</button>
      </div>
    </section>
  );
}
