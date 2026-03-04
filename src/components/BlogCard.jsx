import { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import StatusBadge from './StatusBadge';
import './BlogCard.css';

const SAVE_DELAY = 30000;

function BlogCard({ blog, onStatusUpdate, onContentUpdate, isUpdating }) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(blog.Full_Blog);
  const [saveStatus, setSaveStatus] = useState('idle');
  const timerRef = useRef(null);
  const textareaRef = useRef(null);

  const isLong = blog.Full_Blog && blog.Full_Blog.length > 200;
  const normalizedStatus = (blog.status || '').trim().toLowerCase();
  const isDirty = editedContent !== blog.Full_Blog;

  useEffect(() => {
    setEditedContent(blog.Full_Blog);
    setSaveStatus('idle');
  }, [blog.Full_Blog]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [editing]);

  const scheduleSave = useCallback(
    (content) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        if (content === blog.Full_Blog) return;
        setSaveStatus('saving');
        try {
          await onContentUpdate(blog, content);
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 3000);
        } catch {
          setSaveStatus('error');
        }
      }, SAVE_DELAY);
    },
    [blog, onContentUpdate]
  );

  const handleContentChange = (e) => {
    const value = e.target.value;
    setEditedContent(value);
    scheduleSave(value);
  };

  const handleDoneEditing = () => {
    setEditing(false);
  };

  return (
    <article className="blog-card">
      <div className="card-top">
        <span className="topic-tag">{blog.topic_title}</span>
        <StatusBadge status={blog.status} />
      </div>

      <h2 className="card-title">{blog.idea_title}</h2>

      <div className={`card-content ${expanded || !isLong ? 'expanded' : 'collapsed'}`}>
        {editing ? (
          <textarea
            ref={textareaRef}
            className="card-textarea"
            value={editedContent}
            onChange={handleContentChange}
            onBlur={handleDoneEditing}
          />
        ) : (
          <div
            className="card-markdown"
            onClick={() => { setEditing(true); if (isLong) setExpanded(true); }}
            title="Click to edit"
          >
            <ReactMarkdown>{editedContent || '*No content*'}</ReactMarkdown>
          </div>
        )}
      </div>

      <div className="card-content-footer">
        {isLong && !editing && (
          <button className="expand-toggle" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
        {editing && (
          <button className="expand-toggle" onClick={handleDoneEditing}>
            Done editing
          </button>
        )}
        {isDirty && saveStatus === 'idle' && (
          <span className="save-indicator save-pending">Auto-saves in 30s</span>
        )}
        {saveStatus === 'saving' && (
          <span className="save-indicator save-active">Saving...</span>
        )}
        {saveStatus === 'saved' && (
          <span className="save-indicator save-done">Saved</span>
        )}
        {saveStatus === 'error' && (
          <span className="save-indicator save-error">Save failed</span>
        )}
      </div>

      <div className="card-actions">
        <button
          className="btn-approve"
          onClick={() => onStatusUpdate(blog, 'Approve')}
          disabled={normalizedStatus === 'approve' || isUpdating}
        >
          {isUpdating && normalizedStatus !== 'approved' ? (
            <span className="btn-spinner" />
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
          Approve
        </button>
        <button
          className="btn-reject"
          onClick={() => onStatusUpdate(blog, 'Reject')}
          disabled={normalizedStatus === 'reject' || isUpdating}
        >
          {isUpdating && normalizedStatus !== 'reject' ? (
            <span className="btn-spinner" />
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          )}
          Reject
        </button>
      </div>
    </article>
  );
}

export default BlogCard;
