import React from 'react'
import useStore from '../../store/useStore'
import { PartyPopper, CheckCircle2, ArrowRight, Download } from 'lucide-react'
import { motion } from 'framer-motion'

function ConfirmationScreen() {
  const { transactionId } = useStore()

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-card" 
        style={{ padding: '4rem 2rem' }}
      >
        <div style={{ 
          width: '100px', 
          height: '100px', 
          background: 'rgba(16, 185, 129, 0.1)', 
          borderRadius: '50%', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          margin: '0 auto 2rem auto',
          position: 'relative'
        }}>
          <CheckCircle2 size={60} color="#10b981" />
          <motion.div 
            style={{ position: 'absolute' }}
            animate={{ scale: [1, 1.5, 1], opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <PartyPopper size={40} color="#10b981" />
          </motion.div>
        </div>
        
        <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Loan Disbursed!</h2>
        <p style={{ opacity: 0.7, marginBottom: '2.5rem' }}>
          Congratulations! Your loan of <strong>₹5,00,000</strong> has been successfully credited to your bank account.
        </p>

        <div style={{ 
            background: 'rgba(255, 255, 255, 0.03)', 
            padding: '1.5rem', 
            borderRadius: '1rem', 
            marginBottom: '3rem',
            textAlign: 'left'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Reference ID</span>
            <span style={{ fontFamily: 'monospace' }}>{transactionId.split('-')[0].toUpperCase()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Bank</span>
            <span>HDFC Bank (...1234)</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', opacity: 0.6 }}>Status</span>
            <span style={{ color: '#10b981', fontWeight: 600 }}>SUCCESS</span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          <button className="primary-button" style={{ width: '100%' }}>
            <Download size={18} style={{ marginRight: '0.5rem' }} />
            Download Sanction Letter
          </button>
          <button style={{ 
            background: 'transparent', 
            border: '1px solid rgba(255,255,255,0.1)',
            color: 'white',
            padding: '1rem',
            borderRadius: '0.75rem',
            cursor: 'pointer'
          }} onClick={() => window.location.reload()}>
            Back to Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default ConfirmationScreen
