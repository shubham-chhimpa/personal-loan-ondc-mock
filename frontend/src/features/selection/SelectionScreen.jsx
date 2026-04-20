import React, { useState } from 'react'
import axios from 'axios'
import useStore from '../../store/useStore'
import { ShieldCheck, ArrowRight, Banknote, User, Briefcase, Landmark } from 'lucide-react'
import { motion } from 'framer-motion'

function SelectionScreen() {
  const { catalog_data, transactionId, state } = useStore()
  const [amount, setAmount] = useState('500000')
  const [pan, setPan] = useState('ABCDE1234F')
  const [employmentType, setEmploymentType] = useState('SALARIED')
  const [company, setCompany] = useState('Acme Corp')
  const [salary, setSalary] = useState('100000')
  const [selectingItemId, setSelectingItemId] = useState(null)

  if (!catalog_data) return <div style={{ textAlign: 'center', padding: '5rem' }}>Loading Catalog...</div>

  const providers = catalog_data.providers || []

  const handleSelect = async (providerId, itemId) => {
    setSelectingItemId(itemId)
    try {
      // EXACT FIS12 2.0.2 OFFLINE SELECT: Pre-qualification Details in Tags
      await axios.post('/api/bap/trigger/select', {
        transaction_id: transactionId,
        provider_id: providerId,
        item_id: itemId,
        amount,
        pan,
        employment_type: employmentType,
        company,
        salary
      })
    } catch (err) {
      console.error("Select error", err)
    }
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '2.25rem', fontWeight: 800 }}>Pre-Qualify for Loan</h2>
        <p style={{ opacity: 0.6 }}>Lenders require these details to provide your customized EMI plan.</p>
      </div>

      <div className="glass-card" style={{ marginBottom: '3rem', padding: '2.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
          <div>
            <label className="input-label">Loan Amount (₹)</label>
            <div className="input-wrapper">
              <Banknote size={18} className="input-icon" />
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="custom-input" />
            </div>
          </div>
          <div>
            <label className="input-label">PAN Number</label>
            <div className="input-wrapper">
              <User size={18} className="input-icon" />
              <input type="text" value={pan} onChange={(e) => setPan(e.target.value)} className="custom-input" maxLength={10} />
            </div>
          </div>
          <div>
            <label className="input-label">Employment Type</label>
            <div className="input-wrapper">
              <Briefcase size={18} className="input-icon" />
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className="custom-input">
                <option value="SALARIED">Salaried</option>
                <option value="SELF_EMPLOYED">Self Employed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="input-label">Monthly Salary (₹)</label>
            <div className="input-wrapper">
              <Landmark size={18} className="input-icon" />
              <input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} className="custom-input" />
            </div>
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label className="input-label">Company Name</label>
            <div className="input-wrapper">
              <Briefcase size={18} className="input-icon" />
              <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} className="custom-input" />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        {providers.map((provider) => (
          provider.items.map((item) => (
            <motion.div key={item.id} layout className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <img src={provider.descriptor.images?.[0]?.url} alt="Bank" style={{ width: '64px', height: '64px', borderRadius: '1rem' }} />
                <div>
                  <h3 style={{ margin: 0 }}>{provider.descriptor.name}</h3>
                  <p style={{ margin: '0.25rem 0', fontSize: '0.875rem', opacity: 0.7 }}>{item.descriptor.name}</p>
                  <span style={{ fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <ShieldCheck size={14} /> Verified Offer
                  </span>
                </div>
              </div>
              
              <button 
                className="primary-button"
                onClick={() => handleSelect(provider.id, item.id)}
                disabled={state === 'SELECTING'}
                style={{ minWidth: '200px' }}
              >
                {selectingItemId === item.id && state === 'SELECTING' ? 'Qualifying...' : 'Get Application Form'}
                <ArrowRight size={18} style={{ marginLeft: '0.5rem' }} />
              </button>
            </motion.div>
          ))
        ))}
      </div>
    </div>
  )
}

export default SelectionScreen
