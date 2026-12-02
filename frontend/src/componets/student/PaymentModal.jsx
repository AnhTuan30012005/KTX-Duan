import { useEffect, useState } from 'react'
import { formatVnd } from '../../utils/format.js'

function PaymentModal({
  isOpen,
  title,
  summaryLines,
  amount,
  transferNote,
  allowMethodSelect = true,
  isSubmitting = false,
  errorMessage = '',
  onClose,
  onConfirm,
}) {
  const [method, setMethod] = useState('Trực tuyến (VietQR)')

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose()
        }
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
      >
        <div className="modal-head">
          <div>
            <p className="page-kicker">XÁC NHẬN THANH TOÁN</p>
            <h3 id="payment-modal-title">{title}</h3>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại thanh toán"
          >
            Đóng
          </button>
        </div>

        <div className="modal-body">
          <div className="info-strip">
            {summaryLines.map((line) => (
              <div key={line.label} className="info-cell">
                <span>{line.label}</span>
                <strong>{line.value}</strong>
              </div>
            ))}
            <div className="info-cell">
              <span>Số tiền thanh toán</span>
              <strong style={{ color: 'var(--color-ktx-accent)' }}>{formatVnd(amount)}</strong>
            </div>
          </div>

          <div className="qr-box">
            <svg
              width="76"
              height="76"
              viewBox="0 0 76 76"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="76" height="76" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
              <rect x="8" y="8" width="20" height="20" stroke="#315B7D" strokeWidth="3" />
              <rect x="14" y="14" width="8" height="8" fill="#8F2635" />
              <rect x="48" y="8" width="20" height="20" stroke="#315B7D" strokeWidth="3" />
              <rect x="54" y="14" width="8" height="8" fill="#315B7D" />
              <rect x="8" y="48" width="20" height="20" stroke="#315B7D" strokeWidth="3" />
              <rect x="14" y="54" width="8" height="8" fill="#315B7D" />
              <path
                d="M34 10H42V18H34V10ZM34 24H42V34H34V24ZM10 34H22V42H10V34ZM28 38H44V46H28V38ZM48 34H66V42H48V34ZM34 50H46V58H34V50ZM50 48H66V56H50V48ZM54 60H66V68H54V60ZM36 62H48V68H36V62Z"
                fill="#343A40"
              />
            </svg>
            <div className="qr-meta">
              <strong>Thanh toán trực tuyến KTX ĐH Huế</strong>
              <div>Nội dung: <code>{transferNote}</code></div>
              <div>Hệ thống sẽ ghi nhận trạng thái đã thanh toán ngay sau khi xác nhận.</div>
            </div>
          </div>

          {allowMethodSelect ? (
            <div className="field-group">
              <label className="field-label" htmlFor="payment-method-select">
                Hình thức thanh toán
              </label>
              <select
                id="payment-method-select"
                className="field-select"
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                disabled={isSubmitting}
              >
                <option value="Trực tuyến (VietQR)">Trực tuyến (VietQR)</option>
                <option value="Chuyển khoản ngân hàng">Chuyển khoản ngân hàng</option>
                <option value="Ví điện tử">Ví điện tử</option>
              </select>
            </div>
          ) : null}

          {errorMessage ? (
            <div className="banner-notice is-error" role="alert">
              <div className="banner-copy">
                <p>{errorMessage}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="modal-foot">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onConfirm(method)}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Đang xử lý...' : 'Xác nhận đã thanh toán'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default PaymentModal
