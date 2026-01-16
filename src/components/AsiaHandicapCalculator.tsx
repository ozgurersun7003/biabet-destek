'use client'

import { useState, useEffect } from 'react'

type BetOn = 'A' | 'B'
type HandicapType = 'INTEGER' | 'HALF' | 'QUARTER'
type ResultStatus = 'WIN' | 'LOSS' | 'REFUND' | 'HALF_WIN' | 'HALF_LOSS'

interface CalculationResult {
  result: number
  status: ResultStatus
  details?: {
    bet1?: { handicap: number; result: number; status: ResultStatus }
    bet2?: { handicap: number; result: number; status: ResultStatus }
  }
  explanation?: string
}

export default function AsiaHandicapCalculator() {
  const [teamAScore, setTeamAScore] = useState<string>('')
  const [teamBScore, setTeamBScore] = useState<string>('')
  const [handicap, setHandicap] = useState<string>('')
  const [betOn, setBetOn] = useState<BetOn>('A')
  const [calculationResult, setCalculationResult] = useState<CalculationResult | null>(null)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  const validateInput = (name: string, value: string): string => {
    if (!value.trim()) return ''
    
    if (name === 'teamAScore' || name === 'teamBScore') {
      const num = parseInt(value)
      if (isNaN(num) || num < 0) {
        return 'Lütfen 0 veya pozitif bir tam sayı girin'
      }
    }
    
    if (name === 'handicap') {
      const num = parseFloat(value)
      if (isNaN(num)) {
        return 'Lütfen geçerli bir sayı girin'
      }
    }
    
    return ''
  }

  const handleInputChange = (name: string, value: string) => {
    const error = validateInput(name, value)
    setErrors((prev) => ({ ...prev, [name]: error }))
    
    if (name === 'teamAScore') setTeamAScore(value)
    if (name === 'teamBScore') setTeamBScore(value)
    if (name === 'handicap') setHandicap(value)
    if (name === 'betOn') setBetOn(value as BetOn)
  }

  const getHandicapType = (handicap: number): HandicapType => {
    const decimal = Math.abs(handicap % 1)
    if (decimal === 0) return 'INTEGER'
    if (decimal === 0.5) return 'HALF'
    if (decimal === 0.25 || decimal === 0.75) return 'QUARTER'
    return 'INTEGER'
  }

  const calculateSingleHandicap = (
    teamAScore: number,
    teamBScore: number,
    handicap: number,
    betOn: BetOn
  ): { result: number; status: ResultStatus } => {
    let result: number

    if (betOn === 'A') {
      result = (teamAScore + handicap) - teamBScore
    } else {
      result = (teamBScore + handicap) - teamAScore
    }

    let status: ResultStatus
    if (result > 0) {
      status = 'WIN'
    } else if (result < 0) {
      status = 'LOSS'
    } else {
      status = 'REFUND'
    }

    return { result, status }
  }

  const calculateQuarterHandicap = (
    teamAScore: number,
    teamBScore: number,
    handicap: number,
    betOn: BetOn
  ): CalculationResult => {
    const decimal = Math.abs(handicap % 1)
    const base = Math.floor(Math.abs(handicap)) * (handicap < 0 ? -1 : 1)

    let bet1Handicap: number
    let bet2Handicap: number

    if (decimal === 0.25) {
      bet1Handicap = base
      bet2Handicap = base + (handicap < 0 ? -0.5 : 0.5)
    } else {
      bet1Handicap = base + (handicap < 0 ? -0.5 : 0.5)
      bet2Handicap = base + (handicap < 0 ? -1 : 1)
    }

    const bet1 = calculateSingleHandicap(teamAScore, teamBScore, bet1Handicap, betOn)
    const bet2 = calculateSingleHandicap(teamAScore, teamBScore, bet2Handicap, betOn)

    let status: ResultStatus
    let explanation: string

    if (bet1.status === 'WIN' && bet2.status === 'WIN') {
      status = 'WIN'
      explanation = 'Her iki bahis de kazandı - Tam kazanç'
    } else if (bet1.status === 'LOSS' && bet2.status === 'LOSS') {
      status = 'LOSS'
      explanation = 'Her iki bahis de kaybetti - Tam kayıp'
    } else if ((bet1.status === 'WIN' && bet2.status === 'LOSS') || (bet1.status === 'LOSS' && bet2.status === 'WIN')) {
      status = 'REFUND'
      explanation = 'Bir bahis kazandı, bir bahis kaybetti - İade'
    } else if ((bet1.status === 'WIN' && bet2.status === 'REFUND') || (bet1.status === 'REFUND' && bet2.status === 'WIN')) {
      status = 'HALF_WIN'
      explanation = 'Bir bahis kazandı, bir bahis iade - Yarı kazanç'
    } else if ((bet1.status === 'LOSS' && bet2.status === 'REFUND') || (bet1.status === 'REFUND' && bet2.status === 'LOSS')) {
      status = 'HALF_LOSS'
      explanation = 'Bir bahis kaybetti, bir bahis iade - Yarı kayıp'
    } else {
      status = 'REFUND'
      explanation = 'Her iki bahis de iade - Tam iade'
    }

    return {
      result: (bet1.result + bet2.result) / 2,
      status,
      details: {
        bet1: { ...bet1, handicap: bet1Handicap },
        bet2: { ...bet2, handicap: bet2Handicap },
      },
      explanation,
    }
  }

  const calculate = () => {
    // Clear previous errors
    setErrors({})

    // Validasyon
    const aScore = parseInt(teamAScore)
    const bScore = parseInt(teamBScore)
    const handicapValue = parseFloat(handicap)

    const newErrors: { [key: string]: string } = {}

    if (!teamAScore.trim() || isNaN(aScore) || aScore < 0) {
      newErrors.teamAScore = 'Lütfen geçerli bir A takımı skoru girin (0 veya pozitif tam sayı)'
    }

    if (!teamBScore.trim() || isNaN(bScore) || bScore < 0) {
      newErrors.teamBScore = 'Lütfen geçerli bir B takımı skoru girin (0 veya pozitif tam sayı)'
    }

    if (!handicap.trim() || isNaN(handicapValue)) {
      newErrors.handicap = 'Lütfen geçerli bir handikap değeri girin'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    const handicapType = getHandicapType(handicapValue)

    let result: CalculationResult

    if (handicapType === 'QUARTER') {
      result = calculateQuarterHandicap(aScore, bScore, handicapValue, betOn)
    } else {
      const singleResult = calculateSingleHandicap(aScore, bScore, handicapValue, betOn)
      result = {
        ...singleResult,
        explanation:
          handicapType === 'INTEGER' && singleResult.status === 'REFUND'
            ? 'Beraberlik durumunda iade'
            : handicapType === 'HALF' && singleResult.status === 'REFUND'
            ? 'Yarım handikapta beraberlik olamaz'
            : singleResult.status === 'WIN'
            ? 'Kazanç'
            : 'Kayıp',
      }
    }

    setCalculationResult(result)
  }

  const formatHandicap = (value: number): string => {
    if (value > 0) return `+${value}`
    return value.toString()
  }

  const getStatusDisplay = (status: ResultStatus) => {
    switch (status) {
      case 'WIN':
        return { text: '✅ KAZANÇ', color: 'var(--success)', bg: 'rgba(16, 185, 129, 0.1)' }
      case 'LOSS':
        return { text: '❌ KAYIP', color: 'var(--error)', bg: 'rgba(239, 68, 68, 0.1)' }
      case 'REFUND':
        return { text: '🔄 İADE', color: 'var(--warning)', bg: 'rgba(245, 158, 11, 0.1)' }
      case 'HALF_WIN':
        return { text: '✅ YARIM KAZANÇ', color: '#059669', bg: 'rgba(5, 150, 105, 0.1)' }
      case 'HALF_LOSS':
        return { text: '❌ YARIM KAYIP', color: '#DC2626', bg: 'rgba(220, 38, 38, 0.1)' }
    }
  }

  const isFormValid = () => {
    return (
      teamAScore.trim() !== '' &&
      teamBScore.trim() !== '' &&
      handicap.trim() !== '' &&
      !errors.teamAScore &&
      !errors.teamBScore &&
      !errors.handicap
    )
  }

  return (
    <div className="asia-handicap-calculator">
      <div className="calculator-card">
        <h3 className="calculator-title">📊 Asya Handikap Hesaplayıcı</h3>
        <p className="calculator-description">
          Maç skorlarını ve handikap değerini girerek bahis sonucunuzu otomatik olarak hesaplayın.
        </p>

        <div className="calculator-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="team-a-score">A Takımı Skoru</label>
              <input
                id="team-a-score"
                type="number"
                min="0"
                step="1"
                value={teamAScore}
                onChange={(e) => handleInputChange('teamAScore', e.target.value)}
                placeholder="0"
                className={`form-input ${errors.teamAScore ? 'error' : ''}`}
              />
              {errors.teamAScore && <span className="error-message">{errors.teamAScore}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="team-b-score">B Takımı Skoru</label>
              <input
                id="team-b-score"
                type="number"
                min="0"
                step="1"
                value={teamBScore}
                onChange={(e) => handleInputChange('teamBScore', e.target.value)}
                placeholder="0"
                className={`form-input ${errors.teamBScore ? 'error' : ''}`}
              />
              {errors.teamBScore && <span className="error-message">{errors.teamBScore}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="handicap">Handikap</label>
              <input
                id="handicap"
                type="number"
                step="0.25"
                value={handicap}
                onChange={(e) => handleInputChange('handicap', e.target.value)}
                placeholder="0, 0.5, 0.25, 1.75..."
                className={`form-input ${errors.handicap ? 'error' : ''}`}
              />
              <small className="form-hint">Örn: -1, 0.5, 0.25, 1.75, -0.75</small>
              {errors.handicap && <span className="error-message">{errors.handicap}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="bet-on">Bahis</label>
              <select
                id="bet-on"
                value={betOn}
                onChange={(e) => handleInputChange('betOn', e.target.value)}
                className="form-select"
              >
                <option value="A">A Takımı</option>
                <option value="B">B Takımı</option>
              </select>
            </div>
          </div>

          <button 
            onClick={calculate} 
            className="calculator-button"
            disabled={!isFormValid()}
          >
            Hesapla
          </button>
        </div>

        {calculationResult && (
          <div className="calculator-result">
            <h4 className="result-title">📊 Hesaplama Sonucu</h4>
            <div className="result-details">
              <div className="result-item">
                <span className="result-label">A Takımı Skoru:</span>
                <span className="result-value">{teamAScore}</span>
              </div>
              <div className="result-item">
                <span className="result-label">B Takımı Skoru:</span>
                <span className="result-value">{teamBScore}</span>
              </div>
              <div className="result-item">
                <span className="result-label">Handikap:</span>
                <span className="result-value">{formatHandicap(parseFloat(handicap))}</span>
              </div>
              <div className="result-item">
                <span className="result-label">Bahis:</span>
                <span className="result-value">{betOn === 'A' ? 'A Takımı' : 'B Takımı'}</span>
              </div>
              <div className="result-item">
                <span className="result-label">Hesaplanan Sonuç:</span>
                <span className="result-value">{calculationResult.result.toFixed(2)}</span>
              </div>
            </div>

            {calculationResult.details && (
              <div className="quarter-details">
                <h5 className="quarter-title">🔍 Çeyrek Handikap Detayları</h5>
                <div className="quarter-bets">
                  <div className="quarter-bet">
                    <strong>Bahis 1 (Handikap {formatHandicap(calculationResult.details.bet1!.handicap)}):</strong>
                    <span className={`quarter-status ${calculationResult.details.bet1!.status.toLowerCase()}`}>
                      {getStatusDisplay(calculationResult.details.bet1!.status).text} (Sonuç:{' '}
                      {calculationResult.details.bet1!.result.toFixed(2)})
                    </span>
                  </div>
                  <div className="quarter-bet">
                    <strong>Bahis 2 (Handikap {formatHandicap(calculationResult.details.bet2!.handicap)}):</strong>
                    <span className={`quarter-status ${calculationResult.details.bet2!.status.toLowerCase()}`}>
                      {getStatusDisplay(calculationResult.details.bet2!.status).text} (Sonuç:{' '}
                      {calculationResult.details.bet2!.result.toFixed(2)})
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div
              className="result-status"
              style={{
                color: getStatusDisplay(calculationResult.status).color,
                backgroundColor: getStatusDisplay(calculationResult.status).bg,
                borderColor: getStatusDisplay(calculationResult.status).color,
              }}
            >
              <div className="result-status-text">{getStatusDisplay(calculationResult.status).text}</div>
              {calculationResult.explanation && (
                <div className="result-explanation">{calculationResult.explanation}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
