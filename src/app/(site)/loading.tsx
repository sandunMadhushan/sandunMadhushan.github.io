/** Shown while any public page streams in: an OS window with shimmering placeholders. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" style={{ position: "relative", zIndex: 5, minHeight: "100vh", paddingTop: 46 }}>
      <div
        style={{
          width: "calc(100% - 28px)",
          maxWidth: 1100,
          margin: "0 auto",
          borderRadius: 16,
          background: "rgba(18,19,32,.8)",
          backdropFilter: "blur(30px) saturate(1.5)",
          WebkitBackdropFilter: "blur(30px) saturate(1.5)",
          border: "1px solid rgba(255,255,255,.1)",
          overflow: "hidden",
        }}
      >
        <div style={{ height: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", borderBottom: "1px solid rgba(255,255,255,.07)", background: "rgba(22,23,38,.92)" }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f57" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#febc2e" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#28c840" }} />
          <span className="os-spinner" style={{ margin: "0 auto", width: 16, height: 16, borderWidth: 2 }} />
        </div>
        <div style={{ padding: "clamp(24px,5vw,56px)", display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="os-skel" style={{ height: 14, width: 140 }} />
          <div className="os-skel" style={{ height: "clamp(44px,7vw,96px)", width: "min(620px,90%)" }} />
          <div className="os-skel" style={{ height: 14, width: "min(480px,80%)" }} />
          <div className="os-skel" style={{ height: 14, width: "min(400px,70%)" }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14, marginTop: 18 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="os-skel" style={{ height: 190, borderRadius: 16 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
