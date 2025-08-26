import React, { useState, useEffect, useRef } from 'react';

interface ApiKeyItem {
  id: string;
  key: string;
  createdAt?: number;
  isActive?: boolean;
}

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (apiKey: string) => void; // adds a new key
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onSave }) => {
  const [apiKey, setApiKey] = useState('');
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshKeys = async () => {
    try {
      const list = await window.electron.ipcRenderer.invoke('get-api-keys');
      setKeys(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error('Failed to fetch API keys:', e);
      setKeys([]);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshKeys();
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setApiKey('');
      setKeys([]);
      setCopiedId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    onSave(trimmed); // fire-and-forget send
    setApiKey('');
    await refreshKeys();
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
  };

  const maskKey = (k: string) => {
    if (!k) return '';
    const last4 = k.slice(-4);
    return `•••• •••• •••• ${last4}`;
  };

  const setActive = async (id: string) => {
    try {
      await window.electron.ipcRenderer.invoke('set-active-api-key', id);
      await refreshKeys();
    } catch (e) {
      console.error('Failed to set active key:', e);
    }
  };

  const removeKey = async (id: string) => {
    try {
      await window.electron.ipcRenderer.invoke('remove-api-key', id);
      await refreshKeys();
    } catch (e) {
      console.error('Failed to remove key:', e);
    }
  };

  const copyKey = async (k: string, id: string) => {
    try {
      await navigator.clipboard.writeText(k);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch (e) {
      console.error('Failed to copy key:', e);
    }
  };

  return (
    <div className="api-key-modal-overlay">
      <div className="api-key-modal">
        <div className="modal-header">
          <h3>Gemini API Keys</h3>
          <button className="icon-button close-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-content">
          <p>
            You can save multiple keys for the prompt improvement feature, choose which one is
            active, and copy them when needed.
          </p>

          {/* Add new key */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              ref={inputRef}
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste new API key here"
              className="new-workspace-input"
              style={{ flex: 1 }}
            />
            <button className="primary confirm-button" onClick={handleSave} disabled={!apiKey.trim()}>
              Add
            </button>
          </div>

          {/* Keys list */}
          {keys.length > 0 ? (
            <div>
              {keys.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    border: 'var(--standard-border)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    marginBottom: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="activeKey"
                      checked={!!item.isActive}
                      onChange={() => setActive(item.id)}
                      title="Set as active"
                    />
                    <div style={{ fontFamily: 'monospace' }}>{maskKey(item.key)}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      className="primary"
                      onClick={() => copyKey(item.key, item.id)}
                      title="Copy key"
                    >
                      {copiedId === item.id ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      className="primary cancel-button"
                      onClick={() => removeKey(item.id)}
                      title="Delete key"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ opacity: 0.8 }}>No keys saved yet.</div>
          )}
        </div>
        <div className="modal-actions">
          <button className="primary cancel-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;
  
