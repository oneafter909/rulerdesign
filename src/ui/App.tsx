import { useAppState } from '../content/store';
import { Icon } from './components/Icon';
import { Toolbar } from './components/Toolbar';
import { Overlay } from './overlay/Overlay';
import { Surface } from './overlay/Surface';

export function App({ host }: { host: Element }) {
  const s = useAppState();
  return (
    <div className="pt-root" data-theme={s.settings.theme} data-mode={s.mode}>
      {s.mode !== 'idle' && <Surface host={host} mode={s.mode} />}
      <Overlay s={s} />
      <Toolbar s={s} />
      {s.toast && (
        <div className="pt-toast" role="status" key={s.toast.id}>
          <Icon name="check" size={15} />
          <span>{s.toast.text}</span>
        </div>
      )}
    </div>
  );
}
