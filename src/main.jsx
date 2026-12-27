import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('Yor Forger UI error:', error, info);
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:'100vh',padding:'32px 20px',background:'#09090c',color:'#f4f0ef',fontFamily:'Arial,sans-serif'}}>
        <h1 style={{color:'#e45a70'}}>Yor Forger yuklanmadi</h1>
        <p>Ilova ichida xatolik yuz berdi. Sahifani yangilang. Xatolik tuzatilmasa, quyidagi matnni yuboring:</p>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',color:'#ffc2cc',background:'#191319',padding:'14px',borderRadius:'8px'}}>{String(this.state.error?.message || this.state.error)}</pre>
      </main>;
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <AppErrorBoundary><React.StrictMode><App /></React.StrictMode></AppErrorBoundary>
  );
}
