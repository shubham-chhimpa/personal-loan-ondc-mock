import React, { useState } from 'react'
import useStore from '../../store/useStore'
import axios from 'axios'
import { CreditCard, Building2, ShieldCheck, ArrowRight } from 'lucide-react'

function EmandateScreen() {
  const { transactionId } = useStore()
  const [loading, setLoading] = useState(false)

  const handleSetupMandate = async () => {
    setLoading(true)
    try {
      await axios.post('/api/bap/mock/advance-state', {
        transaction_id: transactionId,
        next_state: 'ESIGN_INITIATED'
      })
    } catch (err) {
      console.error("Mandate error", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            background: 'rgba(59, 130, 246, 0.1)', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto'
          }}>
            <CreditCard size={40} color="#3b82f6" />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Repayment Setup</h2>
          <p style={{ opacity: 0.7 }}>Configure auto-repayment mandate (e-Mandate)</p>
        </div>

        <div style={{ display: 'grid', gap: '1rem', marginBottom: '2.5rem' }}>
          <div style={{ 
            padding: '1.25rem', 
            background: 'rgba(255, 255, 255, 0.05)', 
            border: '2px solid #3b82f6', 
            borderRadius: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <Building2 size={24} />
            <div style={{ flex: 1 }}>
              <h4 style={{ margin: 0 }}>HDFC Bank - 5010...1234</h4>
              <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.5 }}>Savings Account | Verified via Penny Drop</p>
            </div>
            <ShieldCheck size={20} color="#10b981" />
          </div>
        </div>

        <div style={{ 
          background: 'rgba(255, 255, 255, 0.03)', 
          padding: '1.5rem', 
          borderRadius: '1rem', 
          marginBottom: '2.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Mandate Amount</span>
            <span style={{ fontWeight: 600 }}>₹25,000 / Month</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Tenure</span>
            <span style={{ fontWeight: 600 }}>24 Months</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Start Date</span>
            <span style={{ fontWeight: 600 }}>05 May 2024</span>
          </div>
        </div>

        <button 
          className="primary-button" 
          style={{ width: '100%', padding: '1.25rem' }} 
          onClick={handleSetupMandate}
          disabled={loading}
        >
          {loading ? 'Processing...' : 'Authorize Mandate'}
          {!loading && <ArrowRight size={20} style={{ marginLeft: '0.5rem' }} />}
        </button>
      </div>
    </div>
  )
}

export default EmandateScreen
