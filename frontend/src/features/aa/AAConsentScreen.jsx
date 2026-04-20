import React, { useState } from 'react'
import useStore from '../../store/useStore'
import axios from 'axios'
import { ShieldCheck, ArrowRight, UserCheck } from 'lucide-react'

function AAConsentScreen() {
  const { transactionId, state } = useStore()
  const [vua, setVua] = useState('username@okaa')
  const [loading, setLoading] = useState(false)

  const handleRequestConsent = async () => {
    setLoading(true)
    try {
      // In a real ONDC flow, this would trigger an /init or /update call
      // For this mock, we'll simulate the interaction with the AaEngine
      await axios.post('/api/aa/consent/request', {
        vua,
        transaction_id: transactionId
      })
      // The state will be updated by the backend/polling
    } catch (err) {
      console.error("Consent error", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            background: 'rgba(99, 102, 241, 0.1)', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto'
          }}>
            <ShieldCheck size={40} color="#6366f1" />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Account Aggregator</h2>
          <p style={{ opacity: 0.7 }}>Securely share your financial data for loan processing</p>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.875rem', fontWeight: 500 }}>
            Enter your AA Handle (VUA)
          </label>
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              value={vua}
              onChange={(e) => setVua(e.target.value)}
              placeholder="username@aa"
              style={{
                width: '100%',
                padding: '1rem 1rem 1rem 3rem',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '0.75rem',
                color: 'white',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
            <UserCheck size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
          </div>
        </div>

        <div style={{ 
          background: 'rgba(255, 255, 255, 0.03)', 
          padding: '1.5rem', 
          borderRadius: '1rem', 
          marginBottom: '2rem',
          fontSize: '0.875rem'
        }}>
          <h4 style={{ margin: '0 0 0.75rem 0' }}>Data being requested:</h4>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', opacity: 0.7, lineHeight: 1.6 }}>
            <li>6 months of bank statements</li>
            <li>Salary slips data</li>
            <li>Current active loans data</li>
          </ul>
        </div>

        <button 
          className="primary-button" 
          onClick={handleRequestConsent}
          disabled={loading || !vua}
          style={{ width: '100%', padding: '1.25rem', fontSize: '1.125rem' }}
        >
          {loading ? 'Requesting...' : 'Link Account & Share Data'}
          {!loading && <ArrowRight size={20} style={{ marginLeft: '0.5rem' }} />}
        </button>
        
        <p style={{ textAlign: 'center', fontSize: '0.75rem', opacity: 0.5, marginTop: '1.5rem' }}>
          By continuing, you agree to share your financial data with the lender as per the ONDC protocol.
        </p>
      </div>
    </div>
  )
}

export default AAConsentScreen
