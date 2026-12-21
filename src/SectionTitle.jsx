import PixelIcon from './PixelIcon.jsx'

export default function SectionTitle({ icon, id, children }) {
  return (
    <h2 className="section-title" id={id}>
      <PixelIcon name={icon} size={20} />
      {children}
    </h2>
  )
}
