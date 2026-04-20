import React, { useState } from 'react'
import useStore from '../../store/useStore'
import axios from 'axios'
import { FileText, PenTool, CheckCircle, ArrowRight } from 'lucide-react'

function EsignScreen() {
  const { transactionId } = useStore()
  const [loading, setLoading] = useState(false)

  const handleSignAgreement = async () => {
    setLoading(true)
    try {
      await axios.post('/api/bap/trigger/confirm', {
        transaction_id: transactionId
      })
    } catch (err) {
      console.error("Sign error", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Final Agreement</h2>
        <p style={{ opacity: 0.7 }}>Review and digitally sign your loan agreement</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '2rem' }}>
        <div className="glass-card" style={{ height: '500px', overflowY: 'auto', padding: '2rem', fontSize: '0.875rem', lineHeight: 1.6 }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem' }}>
            <h3 style={{ textTransform: 'uppercase' }}>Loan Agreement</h3>
            <p style={{ opacity: 0.5 }}>Transaction ID: {transactionId}</p>
          </div>
          
          <p><strong>BETWEEN:</strong> QuickCash Bank (Lender) AND The Undersigned (Borrower)</p>
          
          <h4>1. LOAN TERMS</h4>
          <p>The Lender agrees to disburse the amount of ₹5,00,000 for a period of 24 months at an interest rate of 10.5% per annum fixed.</p>
          
          <h4>2. REPAYMENT</h4>
          <p>The Borrower agrees to repay the loan in 24 Equal Monthly Installments (EMIs) via the authorized eMandate.</p>
          
          <h4>3. CANCELLATION</h4>
          <p>Cancellation of the loan after disbursement will incur a processing fee of 2% of the principal amount.</p>
          
          <div style={{ height: '200px' }}></div>
          <p style={{ opacity: 0.5, fontStyle: 'italic' }}>--- End of Preview ---</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h4 style={{ margin: '0 0 1rem 0' }}>Approval Checklist</h4>
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
              <CheckCircle size={16} color="#10b981" />
              <span>Identity Verified</span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
              <CheckCircle size={16} color="#10b981" />
              <span>Income Data Verified</span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.875rem' }}>
              <CheckCircle size={16} color="#10b981" />
              <span>Mandate Active</span>
            </div>
          </div>

          <button 
            className="primary-button" 
            style={{ width: '100%', padding: '1.25rem', height: 'auto', flexDirection: 'column', gap: '0.5rem' }} 
            onClick={handleSignAgreement}
            disabled={loading}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PenTool size={20} />
              <span>{loading ? 'Signing...' : 'eSign with Aadhaar'}</span>
            </div>
            <span style={{ fontSize: '0.625rem', opacity: 0.7, fontWeight: 400 }}>Powered by NSDL/Protean</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default EsignScreen
