import { useLocation, useNavigate } from 'react-router-dom';

/** Top-right switch between the tree page ("/") and the classic pages ("/home", "/experience"). */
export default function ViewToggle() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const classic = pathname !== '/';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={classic}
      onClick={() => navigate(classic ? '/' : '/home')}
      className="fixed right-5 top-5 z-40 flex items-center gap-2.5 rounded-full bg-[#f7f1e5]/80 px-3 py-1.5 backdrop-blur-sm text-[11px] uppercase tracking-[0.22em] text-[#2f2620]/60 transition hover:text-[#2f2620]"
    >
      classic
      <span
        className={[
          'relative inline-block h-[18px] w-[34px] rounded-full border border-[#2f2620]/45 transition-colors duration-300',
          classic ? 'bg-[#b5322a]/85' : 'bg-transparent',
        ].join(' ')}
      >
        <span
          className={[
            'absolute top-[2px] h-3 w-3 rounded-full transition-all duration-300',
            classic ? 'left-[18px] bg-[#fbf6ea]' : 'left-[2px] bg-[#2f2620]/70',
          ].join(' ')}
        />
      </span>
    </button>
  );
}
