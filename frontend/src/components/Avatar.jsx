import { getAvatarGradient, getInitials } from '../utils/formatters';

export default function Avatar({ username, size = 'md', className = '' }) {
  return (
    <div
      className={`avatar avatar-${size} ${className}`.trim()}
      style={{ background: getAvatarGradient(username) }}
      aria-hidden="true"
    >
      {getInitials(username)}
    </div>
  );
}
