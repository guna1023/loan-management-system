import { ArrowRight, BarChart3, CircleDollarSign, ClipboardList, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import './App.css'

function App() {
  return (
    <main className="app-shell">
      <nav className="topbar">
        <div className="brand-mark"><CircleDollarSign size={24} /> Ledgerly</div>
        <span className="phase-label">Phase 1 · Foundation</span>
      </nav>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">Loan operations, made clear</p>
          <h1>Keep every loan moving in the right direction.</h1>
          <p className="hero-text">A focused workspace for customers, repayment schedules, and the financial records that keep your business steady.</p>
          <Link className="primary-button" to="/login">Open secure workspace <ArrowRight size={18} /></Link>
        </div>
        <div className="summary-panel" aria-label="Application preview">
          <div className="panel-heading"><span>Portfolio overview</span><BarChart3 size={20} /></div>
          <div className="balance">₹2,48,500 <span>outstanding</span></div>
          <div className="progress-track"><div className="progress-value" /></div>
          <div className="panel-meta"><span><strong>18</strong> active loans</span><span><strong>92%</strong> on schedule</span></div>
          <div className="mini-row"><span className="mini-icon green"><ClipboardList size={17} /></span><span>Next collection</span><strong>₹18,400</strong></div>
          <div className="mini-row"><span className="mini-icon blue"><ShieldCheck size={17} /></span><span>Records protected</span><strong>Ready</strong></div>
        </div>
      </section>
      <section className="feature-strip">
        <div><strong>One source of truth</strong><span>Keep customer and loan records together.</span></div>
        <div><strong>Built for clarity</strong><span>See what is due, paid, and outstanding.</span></div>
        <div><strong>Ready to grow</strong><span>Start small, then add secure workflows.</span></div>
      </section>
    </main>
  )
}

export default App
