import SettingsForm from './settings/SettingsForm';

type SettingsDialogProps = {
  open: boolean;
  onClose: () => void;
};

export default function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  if (!open) return null;

  return (
    <div
      className="modal modal-open"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="modal-box max-w-md">
        <h2 className="mb-4 text-lg font-semibold">Settings</h2>
        <SettingsForm />
        <div className="modal-action">
          <button className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      {/* Clicking the dark background closes the dialog. */}
      <div className="modal-backdrop" onClick={onClose} />
    </div>
  );
}
