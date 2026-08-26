const MeshBackground = () => (
  <div className="mesh-bg">
    <div
      className="mesh-blob"
      style={{ width: 420, height: 420, top: "-8%", left: "-6%", background: "#6C5CE7" }}
    />
    <div
      className="mesh-blob"
      style={{ width: 380, height: 380, bottom: "-10%", right: "-8%", background: "#FF6B5B", animationDelay: "3s" }}
    />
    <div
      className="mesh-blob"
      style={{ width: 300, height: 300, top: "40%", left: "45%", background: "#8B7CF6", animationDelay: "6s" }}
    />
  </div>
);

export default MeshBackground;
