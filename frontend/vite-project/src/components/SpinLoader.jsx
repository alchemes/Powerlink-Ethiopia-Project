import React from 'react';

/**
 * Full-screen overlay spinner shown during async operations (submit, approve, etc.)
 * Usage: {submitting && <SpinLoader message="Submitting your request..." />}
 */
const SpinLoader = ({ message = 'Processing...' }) => (
    <div className="spin-loader-overlay">
        <div className="spin-loader-content">
            <div className="spin-loader-spinner"></div>
            <p className="spin-loader-message">{message}</p>
        </div>
    </div>
);

export default SpinLoader;
