import Loader from "../Loader/Loader";

export default function LoadingSpinner({ fullScreen = false, text = "Loading...", size = 36 }) {
  const wrapperStyle = fullScreen
    ? {
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
      }
    : {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "16px",
      };

  return (
    <div aria-live="polite" style={wrapperStyle}>
      <Loader size={size} />
      {text && <span>{text}</span>}
    </div>
  );
}
