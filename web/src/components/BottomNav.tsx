/**
 * Thanh điều hướng dưới cho điện thoại — 3 khu vực chính, nút lớn dễ bấm
 * bằng một tay. Trên màn hình lớn thì dùng menu bên của AppShell.
 */
import { BA_KHU_VUC_CHINH } from '../lib/menu';

type Props = {
  dangChon: string;
  onChon: (key: string) => void;
};

export default function BottomNav({ dangChon, onChon }: Props): JSX.Element {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-lg">
        {BA_KHU_VUC_CHINH.map(muc => {
          const chon = muc.key === dangChon;
          return (
            <button
              key={muc.key}
              type="button"
              onClick={() => onChon(muc.key)}
              aria-current={chon ? 'page' : undefined}
              className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 px-1 text-[11.5px] font-semibold ${
                chon ? 'text-accent' : 'text-ink-muted'
              }`}
            >
              <span aria-hidden className="text-[19px] leading-none">
                {muc.icon}
              </span>
              <span>{muc.nhan}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
