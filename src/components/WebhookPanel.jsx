import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { triggerTopicGenerator, triggerIdeaGenerator, triggerBlogGenerator } from '../services/webhookService';
import './WebhookPanel.css';

const AI_MODELS = [
  { value: 'openai/gpt-5', label: 'GPT-5' },
  { value: 'google/gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro' },
  { value: 'anthropic/claude-opus-4.6', label: 'Claude Opus 4.6' },
];

const ACTIONS = [
  {
    key: 'topic',
    label: 'Generate Topics',
    sheet: 'AI_Model',
    cell: 'B2',
    trigger: triggerTopicGenerator,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    key: 'idea',
    label: 'Generate Ideas',
    sheet: 'AI_Model',
    cell: 'B3',
    trigger: triggerIdeaGenerator,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6" /><path d="M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
      </svg>
    ),
  },
  {
    key: 'blog',
    label: 'Generate Blogs',
    sheet: 'AI_Model',
    cell: 'B4',
    trigger: triggerBlogGenerator,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
];

function WebhookPanel({ onComplete, onModelChange }) {
  const [loading, setLoading] = useState(null);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [models, setModels] = useState({
    topic: AI_MODELS[0].value,
    idea: AI_MODELS[0].value,
    blog: AI_MODELS[0].value,
  });
  const [modelSaving, setModelSaving] = useState(null);

  const handleTrigger = async (action) => {
    setLoading(action.key);
    setError(null);

    try {
      const data = await action.trigger();
      setResponse({ key: action.key, label: action.label, data });
    } catch (err) {
      setError({ key: action.key, label: action.label, message: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleModelChange = async (actionKey, sheet, cell, value) => {
    setModels((prev) => ({ ...prev, [actionKey]: value }));
    setModelSaving(actionKey);
    try {
      await onModelChange(sheet, cell, value);
    } catch {
      // error shown by Dashboard
    } finally {
      setModelSaving(null);
    }
  };

  // Extract a clean display from the response data
  const formatResponse = (data) => {
    // Handle array — take first item
    const item = Array.isArray(data) ? data[0] : data;
    if (!item) return { message: 'No data returned.' };

    // If it's a string, show as-is
    if (typeof item === 'string') return { message: item };

    // If it's an object, find the longest string value as the main message
    if (typeof item === 'object') {
      let mainKey = null;
      let mainLen = 0;
      const meta = {};

      for (const [key, val] of Object.entries(item)) {
        if (typeof val === 'string' && val.length > mainLen) {
          // Move previous main to meta
          if (mainKey) meta[mainKey] = item[mainKey];
          mainKey = key;
          mainLen = val.length;
        } else if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
          meta[key] = val;
        }
      }

      if (mainKey) {
        return {
          message: item[mainKey],
          meta: Object.keys(meta).length ? meta : null,
        };
      }
    }

    // Fallback: show JSON
    return { message: null, raw: item };
  };

  // Response screen view
  if (response) {
    const formatted = formatResponse(response.data);
    return (
      <section className="webhook-response-screen">
        <div className="response-screen-header">
          <button className="back-btn" onClick={() => { setResponse(null); if (onComplete) onComplete(); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
            Back to blogs
          </button>
          <span className="response-screen-title">{response.label} — Response</span>
        </div>
        <div className="response-screen-body">
          {formatted.message ? (
            <div className="response-message"><ReactMarkdown>{formatted.message}</ReactMarkdown></div>
          ) : (
            <pre className="response-raw">{JSON.stringify(formatted.raw, null, 2)}</pre>
          )}
          {formatted.meta && (
            <div className="response-meta">
              {Object.entries(formatted.meta).map(([key, val]) => (
                <span key={key} className="response-meta-tag">{key}: {val}</span>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="webhook-panel">
      <div className="webhook-actions">
        {ACTIONS.map((action) => (
          <div key={action.key} className="webhook-action-group">
            <button
              className={`webhook-btn webhook-btn--${action.key}`}
              onClick={() => handleTrigger(action)}
              disabled={loading !== null}
            >
              {loading === action.key ? (
                <span className="webhook-spinner" />
              ) : (
                action.icon
              )}
              {action.label}
            </button>
            <div className="model-select-wrapper">
              <select
                className="model-select"
                value={models[action.key]}
                onChange={(e) => handleModelChange(action.key, action.sheet, action.cell, e.target.value)}
                disabled={modelSaving === action.key}
              >
                {AI_MODELS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              {modelSaving === action.key && <span className="model-saving">Saving...</span>}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="webhook-error">
          <div className="webhook-response-header">
            <span className="webhook-response-label">{error.label} — Error</span>
            <button className="webhook-dismiss" onClick={() => setError(null)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <p className="webhook-error-msg">{error.message}</p>
        </div>
      )}
    </section>
  );
}

export default WebhookPanel;
