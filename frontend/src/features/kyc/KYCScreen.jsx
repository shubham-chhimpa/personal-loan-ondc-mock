import React, { useState } from 'react'
import useStore from '../../store/useStore'
import axios from 'axios'
import { Fingerprint, Loader2, ShieldCheck } from 'lucide-react'

function KYCScreen() {
  const { transactionId } = useStore()
  const [aadhaar, setAadhaar] = useState('5555 4444 3333')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1) // 1: Input, 2: OTP

  const handleStartKYC = () => {
    setLoading(false)
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setStep(2)
    }, 1500)
  }

  const handleVerifyOTP = async () => {
    setLoading(true)
    try {
      await axios.post('/api/bap/trigger/init', {
        transaction_id: transactionId
      })
    } catch (err) {
      console.error("KYC error", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
        <div style={{ 
          width: '80px', 
          height: '80px', 
          background: 'rgba(16, 185, 129, 0.1)', 
          borderRadius: '50%', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          margin: '0 auto 1.5rem auto'
        }}>
          <Fingerprint size={40} color="#10b981" />
        </div>
        
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>KYC Verification</h2>
        <p style={{ opacity: 0.7, marginBottom: '2rem' }}>Complete your Aadhaar-based digital KYC to proceed with the loan</p>

        {step === 1 ? (
          <div>
            <div style={{ marginBottom: '2rem', textAlign: 'left' }}>
              <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.875rem' }}>Aadhaar Number</label>
              <input 
                type="text" 
                value={aadhaar}
                onChange={(e) => setAadhaar(e.target.value)}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '0.75rem',
                  color: 'white',
                  fontSize: '1.25rem',
                  letterSpacing: '0.2rem',
                  textAlign: 'center'
                }}
                maxLength={14}
              />
            </div>
            <button className="primary-button" style={{ width: '100%' }} onClick={handleStartKYC} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : 'Link Aadhaar'}
            </button>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '2rem', textAlign: 'left' }}>
              <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.875rem' }}>Enter 6-digit OTP</label>
              <input 
                type="text" 
                placeholder="0 0 0 0 0 0"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '0.75rem',
                  color: 'white',
                  fontSize: '1.5rem',
                  letterSpacing: '0.5rem',
                  textAlign: 'center'
                }}
              />
              <p style={{ fontSize: '0.75rem', marginTop: '1rem', opacity: 0.5 }}>OTP sent to registered mobile *******890</p>
            </div>
            <button className="primary-button" style={{ width: '100%' }} onClick={handleVerifyOTP} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : 'Verify & Continue'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default KYCScreen
