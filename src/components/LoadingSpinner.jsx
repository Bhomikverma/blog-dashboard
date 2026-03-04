import './LoadingSpinner.css';

function LoadingSpinner({ message }) {
  return (
    <div className="loading-container">
      <div className="spinner" />
      {message && <p className="loading-text">{message}</p>}
    </div>
  );
}

export default LoadingSpinner;
