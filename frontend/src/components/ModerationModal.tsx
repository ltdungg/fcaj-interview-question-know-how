import React, { useState } from 'react';
import './ModerationModal.css';

interface ModerationModalProps {
  isOpen: boolean;
  title: string;
  actionText: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

const ModerationModal: React.FC<ModerationModalProps> = ({
  isOpen,
  title,
  actionText,
  onConfirm,
  onCancel,
}) => {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="glass-panel modal-content">
        <h2>{title}</h2>
        <p>As a moderator, you must provide a reason for this action. This will be sent as a notification to the author.</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason for moderation..."
          rows={4}
          className="moderation-textarea"
        />
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button 
            className="btn btn-primary" 
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim()}
          >
            {actionText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModerationModal;
