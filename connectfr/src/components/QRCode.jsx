import { QRCodeSVG } from 'qrcode.react'

export default function QRCode({ value, size = 180 }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow-card inline-block">
      <QRCodeSVG
        value={value}
        size={size}
        level="H"
        includeMargin={false}
        bgColor="#FFFFFF"
        fgColor="#191919"
      />
    </div>
  )
}
