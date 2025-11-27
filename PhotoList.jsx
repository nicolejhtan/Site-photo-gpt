import React from "react";

export default function PhotoList({ photos = [], onDelete }) {
  if (!photos.length) {
    return <div className="empty">No photos yet — use the camera above.</div>;
  }

  return (
    <section className="photo-list">
      {photos.map((p) => (
        <article className="photo-card" key={p.id}>
          <div className="thumb">
            <img src={p.dataURL} alt={`photo-${p.id}`} />
          </div>
          <div className="meta">
            <div><strong>Project:</strong> {p.project || <em>-</em>}</div>
            <div><strong>Location:</strong> {p.locationName || <em>-</em>}</div>
            <div><strong>Notes:</strong> {p.notes || <em>-</em>}</div>
            <div><strong>Tags:</strong> {(p.tags&&p.tags.join(", ")) || <em>-</em>}</div>
            <div><strong>Time:</strong> {new Date(p.timestamp).toLocaleString()}</div>
            <div><strong>Coords:</strong> {p.latitude ? `${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}` : <em>unavailable</em>}</div>
            <div className="card-actions">
              <a href={p.dataURL} download={`photo-${p.id}.jpg`} className="btn">Download</a>
              <button onClick={()=>onDelete(p.id)} className="btn danger">Delete</button>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
