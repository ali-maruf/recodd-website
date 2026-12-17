/** Grain + scanlines across the entire site. Never interactive. */
export default function FXOverlay() {
  return (
    <div className="fx-overlay" aria-hidden="true">
      <div className="fx-scanlines" />
      <div className="fx-grain" />
    </div>
  );
}
