import React, { useState } from 'react'
import useStore from '../../store/useStore'
import axios from 'axios'
import { Search, Loader2, Sparkles, ShieldCheck } from 'lucide-react'
import { motion } from 'framer-motion'

function DiscoveryScreen() {
  const { setTransactionId, setState } = useStore()
  const [loading, setLoading] = useState(false)

  const handleSearch = async () => {
    setLoading(true)
    try {
      // STRICT FIS12 2.0.2 DISCOVERY: Search by Category
      const res = await axios.post('/api/bap/trigger/search', {
        category_id: "PERSONAL_LOAN"
      })
      
      if (res.data.res_data) {
        setTransactionId(res.data.res_data.transaction_id)
        setState('SEARCHING')
      }
    } catch (err) {
      console.error("Search error", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-card"
        style={{ padding: '3.5rem 2rem', textAlign: 'center' }}
      >
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ 
            width: '64px', 
            height: '64px', 
            background: 'rgba(99, 102, 241, 0.1)', 
            borderRadius: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto'
          }}>
            <Search size={32} color="#6366f1" />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Personal Loan Discovery</h2>
          <p style={{ opacity: 0.6, fontSize: '1.125rem' }}>
            Broaden your horizons. Find authorized lenders on the ONDC network.
          </p>
        </div>

        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '1.5rem', 
          marginBottom: '2.5rem',
          textAlign: 'left'
        }}>
          <div style={{ 
            background: 'rgba(255,255,255,0.03)', 
            padding: '1.25rem', 
            borderRadius: '1rem',
            border: '1px solid rgba(255,255,255,0.05)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{ background: '#6366f1', width: '8px', height: '8px', borderRadius: '50%' }}></div>
            <div>
              <span style={{ fontSize: '0.875rem', display: 'block', opacity: 0.5 }}>Service Category</span>
              <span style={{ fontWeight: 600 }}>Personal Loan (FIS12)</span>
            </div>
          </div>
        </div>

        <button 
          className="primary-button" 
          onClick={handleSearch} 
          disabled={loading}
          style={{ width: '100%', padding: '1.25rem', fontSize: '1.125rem' }}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" style={{ marginRight: '0.75rem' }} /> 
              Broadcasting Intent...
            </>
          ) : (
            <>Search ONDC Network</>
          )}
        </button>

        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '2rem', opacity: 0.4, fontSize: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={14} /> 100% Secure
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={14} /> AI Powered
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default DiscoveryScreen
