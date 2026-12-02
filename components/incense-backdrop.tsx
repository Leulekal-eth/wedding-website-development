export function IncenseBackdrop() {
  return (
    <div className="incense-backdrop" aria-hidden="true">
      <video
        className="incense-video"
        src="/videos/incense-priest.mp4"
        poster="/images/invitation-centerpiece.jpeg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />
      <div className="incense-vignette" />
    </div>
  )
}
