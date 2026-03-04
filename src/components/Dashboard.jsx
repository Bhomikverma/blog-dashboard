import { useState, useEffect, useCallback } from 'react';
import { useMsal } from '@azure/msal-react';
import { fetchBlogs, updateBlogStatus, updateBlogContent, updateModelSelection } from '../services/graphService';
import WebhookPanel from './WebhookPanel';
import BlogCard from './BlogCard';
import LoadingSpinner from './LoadingSpinner';
import ErrorMessage from './ErrorMessage';
import './Dashboard.css';

const FILTERS = ['all', 'pending', 'Approve', 'Reject'];

function Dashboard() {
  const { instance } = useMsal();
  const [blogs, setBlogs] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [updatingRows, setUpdatingRows] = useState(new Set());

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { blogs: data, columnMap: cols } = await fetchBlogs(instance);
      setBlogs(data);
      setColumnMap(cols);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [instance]);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  const handleStatusUpdate = async (blog, newStatus) => {
    const previousStatus = blog.status;

    setBlogs((prev) =>
      prev.map((b) => (b.rowIndex === blog.rowIndex ? { ...b, status: newStatus } : b))
    );
    setUpdatingRows((prev) => new Set(prev).add(blog.rowIndex));

    try {
      await updateBlogStatus(instance, blog.rowIndex, columnMap['status'], newStatus);
    } catch (err) {
      setBlogs((prev) =>
        prev.map((b) => (b.rowIndex === blog.rowIndex ? { ...b, status: previousStatus } : b))
      );
      setError(`Failed to update: ${err.message}`);
    } finally {
      setUpdatingRows((prev) => {
        const next = new Set(prev);
        next.delete(blog.rowIndex);
        return next;
      });
    }
  };

  const handleModelChange = async (sheetName, cellAddress, modelValue) => {
    try {
      await updateModelSelection(instance, sheetName, cellAddress, modelValue);
    } catch (err) {
      setError(`Failed to update model: ${err.message}`);
      throw err;
    }
  };

  const handleContentUpdate = async (blog, newContent) => {
    try {
      await updateBlogContent(instance, blog.rowIndex, columnMap['Full_Blog'], newContent);
      setBlogs((prev) =>
        prev.map((b) => (b.rowIndex === blog.rowIndex ? { ...b, Full_Blog: newContent } : b))
      );
    } catch (err) {
      setError(`Failed to save content: ${err.message}`);
      throw err;
    }
  };

  const filteredBlogs = blogs.filter((blog) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return !blog.status || !['Approve', 'Reject'].includes(blog.status.trim());
    return blog.status.trim() === filter;
  });

  const counts = {
    all: blogs.length,
    pending: blogs.filter((b) => !b.status || !['Approve', 'Reject'].includes(b.status.trim())).length,
    Approve: blogs.filter((b) => b.status.trim() === 'Approve').length,
    Reject: blogs.filter((b) => b.status.trim() === 'Reject').length,
  };

  if (loading) {
    return (
      <main className="dashboard">
        <LoadingSpinner message="Loading blog posts..." />
      </main>
    );
  }

  return (
    <main className="dashboard">
      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      <WebhookPanel onComplete={loadBlogs} onModelChange={handleModelChange} />

      <div className="dashboard-toolbar">
        <div className="filter-group">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : f === 'Reject' ? 'Rejected' : f}
              <span className="filter-count">{counts[f]}</span>
            </button>
          ))}
        </div>
        <button className="refresh-btn" onClick={loadBlogs} disabled={loading}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          Refresh
        </button>
      </div>

      {filteredBlogs.length === 0 ? (
        <div className="empty-state">
          <p>No blog posts found{filter !== 'all' ? ` with status "${filter === 'pending' ? 'Pending' : filter === 'Reject' ? 'Rejected' : filter}"` : ''}.</p>
        </div>
      ) : (
        <div className="blog-list">
          {filteredBlogs.map((blog) => (
            <BlogCard
              key={blog.rowIndex}
              blog={blog}
              onStatusUpdate={handleStatusUpdate}
              onContentUpdate={handleContentUpdate}
              isUpdating={updatingRows.has(blog.rowIndex)}
            />
          ))}
        </div>
      )}
    </main>
  );
}

export default Dashboard;
