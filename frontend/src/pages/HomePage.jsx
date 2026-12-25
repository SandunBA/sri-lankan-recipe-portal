import { useEffect, useState } from 'react';
import api from '../services/api.js';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('Checking backend connection...');

  useEffect(() => {
    api
      .get('/health/')
      .then((res) => setApiStatus(`Connected: ${res.data.project}`))
      .catch(() => setApiStatus('Backend offline — start Django server on port 8000'));
  }, []);

  
}
