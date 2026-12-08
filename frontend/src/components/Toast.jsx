export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const alertClass = toast.type === "error" ? "alert-danger" : "alert-success";

  return (
    <div className={`alert ${alertClass} alert-dismissible shadow-sm floating-alert`} role="alert">
      <span>{toast.message}</span>
      <button type="button" className="btn-close" aria-label="Close" onClick={onDismiss} />
    </div>
  );
}
