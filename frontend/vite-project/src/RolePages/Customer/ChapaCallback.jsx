import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../../config/api';
import SpinLoader from '../../components/SpinLoader';

const ChapaCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Processing payment...');

  useEffect(() => {
    (async () => {
      try {
        const tx_ref = searchParams.get('tx_ref');
        const verified = searchParams.get('verified');
        const error = searchParams.get('error');

        if (error) {
          setStatus('error');
          setMessage(`Payment failed: ${error}`);
          setTimeout(() => navigate('/tickets'), 3000);
          return;
        }

        if (verified === 'true') {
          setStatus('success');
          setMessage('Payment verified successfully! Redirecting...');
          setTimeout(() => navigate('/tickets'), 2000);
        } else if (verified === 'false') {
          setStatus('error');
          setMessage('Payment verification failed. Please try again.');
          setTimeout(() => navigate('/tickets'), 3000);
        } else {
          // If no verified param, try to verify the transaction
          if (tx_ref) {
            const verifyRes = await fetch(`${API_BASE_URL}/api/payments/chapa/verify/${encodeURIComponent(tx_ref)}`);
            const verifyData = await verifyRes.json();
            
            if (verifyData.verified) {
              setStatus('success');
              setMessage('Payment verified successfully! Redirecting...');
              setTimeout(() => navigate('/tickets'), 2000);
            } else {
              setStatus('pending');
              setMessage('Payment is being processed. Please wait...');
              setTimeout(() => navigate('/tickets'), 3000);
            }
          } else {
            setStatus('error');
            setMessage('No transaction reference found.');
            setTimeout(() => navigate('/tickets'), 3000);
          }
        }
      } catch (err) {
        console.error('Callback error:', err);
        setStatus('error');
        setMessage('An error occurred processing your payment.');
        setTimeout(() => navigate('/tickets'), 3000);
      }
    })();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow p-8 text-center">
        {status === 'loading' && (
          <>
            <SpinLoader message={message} />
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="text-5xl mb-4">✓</div>
            <h2 className="text-2xl font-bold text-green-600 mb-2">Payment Successful</h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div className="text-5xl mb-4">✗</div>
            <h2 className="text-2xl font-bold text-red-600 mb-2">Payment Failed</h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}
        
        {status === 'pending' && (
          <>
            <div className="text-5xl mb-4">⏳</div>
            <h2 className="text-2xl font-bold text-yellow-600 mb-2">Processing</h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}
      </div>
    </div>
  );
};

export default ChapaCallback;
