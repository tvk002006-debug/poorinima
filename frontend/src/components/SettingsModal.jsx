import React, { useState, useEffect } from 'react';
import { X, User, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsModal({ isOpen, onClose }) {
  const { user, updateProfile, isGuest } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPassword('');
      setError('');
      setSuccess('');
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (isGuest()) {
      setError('Guest users cannot update their profile. Please register an account.');
      return;
    }

    setIsLoading(true);

    try {
      // Only send fields that have changed or been provided
      const updateName = name !== user.name ? name : undefined;
      const updateEmail = email !== user.email ? email : undefined;
      const updatePassword = password ? password : undefined;

      if (!updateName && !updateEmail && !updatePassword) {
        setError('No changes made.');
        setIsLoading(false);
        return;
      }

      await updateProfile(updateName, updateEmail, updatePassword);
      setSuccess('Profile updated successfully!');
      setPassword(''); // clear password field on success
      
      // Auto close after 2 seconds on success
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="settings-modal">
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        
        <div className="modal-content">
          <form onSubmit={handleSubmit} className="settings-form">
            
            {error && <div className="alert error">{error}</div>}
            {success && <div className="alert success">{success}</div>}

            <div className="form-group">
              <label>Name</label>
              <div className="input-with-icon">
                <User size={18} className="icon" />
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  disabled={isGuest()}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email</label>
              <div className="input-with-icon">
                <Mail size={18} className="icon" />
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your Email"
                  disabled={isGuest()}
                />
              </div>
            </div>

            <div className="form-group">
              <label>New Password (Optional)</label>
              <div className="input-with-icon">
                <Lock size={18} className="icon" />
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                  disabled={isGuest()}
                />
              </div>
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="btn-cancel" 
                onClick={onClose}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-save" 
                disabled={isLoading || isGuest()}
              >
                {isLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          animation: fadeIn 0.2s ease-out;
          backdrop-filter: blur(2px);
        }

        .settings-modal {
          background: #ffffff;
          width: 90%;
          max-width: 440px;
          border-radius: 16px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
          overflow: hidden;
          animation: slideUp 0.3s ease-out;
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid #eaeaea;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
          color: #1a1a1a;
          font-family: 'Inter', sans-serif;
        }

        .close-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          padding: 4px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .close-btn:hover {
          background: #f5f5f5;
          color: #1a1a1a;
        }

        .modal-content {
          padding: 24px;
        }

        .settings-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group label {
          font-size: 13px;
          font-weight: 500;
          color: #444;
          font-family: 'Inter', sans-serif;
        }

        .input-with-icon {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-with-icon .icon {
          position: absolute;
          left: 12px;
          color: #888;
        }

        .input-with-icon input {
          width: 100%;
          padding: 10px 12px 10px 38px;
          border: 1px solid #dcdcdc;
          border-radius: 8px;
          font-size: 14px;
          font-family: 'Inter', sans-serif;
          transition: border-color 0.2s, box-shadow 0.2s;
          outline: none;
        }

        .input-with-icon input:focus {
          border-color: #1a1a1a;
          box-shadow: 0 0 0 3px rgba(0,0,0,0.05);
        }

        .input-with-icon input:disabled {
          background-color: #f9f9f9;
          color: #888;
          cursor: not-allowed;
        }

        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 12px;
        }

        .btn-cancel {
          padding: 10px 16px;
          background: none;
          border: 1px solid #dcdcdc;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #444;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-cancel:hover {
          background: #f5f5f5;
        }

        .btn-save {
          padding: 10px 20px;
          background: #1a1a1a;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #ffffff;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-save:hover:not(:disabled) {
          background: #333;
        }

        .btn-save:disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .alert {
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
        }

        .alert.error {
          background-color: #fee2e2;
          color: #dc2626;
          border: 1px solid #f87171;
        }

        .alert.success {
          background-color: #dcfce7;
          color: #16a34a;
          border: 1px solid #4ade80;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
