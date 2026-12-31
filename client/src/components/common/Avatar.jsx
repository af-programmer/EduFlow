import { useFileUrl } from '../../hooks/useFileUrl';

export default function Avatar({ user, className = '', fallbackClassName = '' }) {
  const url = useFileUrl(user?.avatar_url);

  if (url) return <img src={url} alt={user.name} className={`${className} object-cover`} />;
  return (
    <div className={`${className} flex items-center justify-center font-semibold ${fallbackClassName}`}>
      {user?.name?.[0]?.toUpperCase()}
    </div>
  );
}
