import { Download, PenTool, Smartphone, Tablet, Volume2, X } from 'lucide-react';

interface AndroidInstallModalProps {
  open: boolean;
  canPromptInstall: boolean;
  onTriggerInstall: () => void;
  onClose: () => void;
}

export function AndroidInstallModal({
  open,
  canPromptInstall,
  onTriggerInstall,
  onClose,
}: AndroidInstallModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Instalar en Android">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <Smartphone size={22} />
            <h2>Usar como App en tu Celular y Tablet Android</h2>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Cerrar guía"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-intro">
            Esta aplicación es una <strong>PWA (App Web Progresiva)</strong>: se instala en
            tu Samsung con <strong>Android 16 / One UI 8.5</strong> y en tu Tablet sin
            necesidad de programar ni usar Android Studio, y luego funciona{' '}
            <strong>sin conexión a internet</strong>.
          </p>

          {canPromptInstall && (
            <div className="install-now-box">
              <span>Tu navegador permite instalarla directamente con un toque:</span>
              <button type="button" className="btn-primary" onClick={onTriggerInstall}>
                <Download size={16} />
                <span>Instalar Hanzi Studio ahora</span>
              </button>
            </div>
          )}

          <div className="guide-step-box">
            <h3>
              <Smartphone size={17} />
              <span>1. En Samsung One UI 8.5 / Chrome / Samsung Internet</span>
            </h3>
            <ol>
              <li>
                Abre esta misma dirección web en <strong>Google Chrome</strong> o{' '}
                <strong>Samsung Internet</strong> en tu celular o tablet.
              </li>
              <li>
                Toca el menú <strong>⋮</strong> (arriba a la derecha en Chrome) o{' '}
                <strong>≡</strong> (abajo en Samsung Internet).
              </li>
              <li>
                Elige <strong>"Añadir a pantalla de inicio"</strong> →{' '}
                <strong>"Instalar aplicación"</strong>.
              </li>
              <li>
                ¡Listo! Aparecerá el ícono rojo <strong>汉 (Hanzi Studio)</strong> junto a tus
                apps y abrirá a pantalla completa.
              </li>
            </ol>
          </div>

          <div className="guide-step-box">
            <h3>
              <Tablet size={17} />
              <PenTool size={17} />
              <span>2. Dibujar con dedo o lápiz (S-Pen / Stylus)</span>
            </h3>
            <ul>
              <li>
                En <strong>Practicar Orden</strong>, dibuja trazo por trazo con el dedo o
                lápiz; la pantalla queda bloqueada para no moverse mientras trazas.
              </li>
              <li>
                En <strong>Caligrafía Libre</strong> en tu Tablet, activa el botón{' '}
                <strong>"Solo Lápiz"</strong> para poder apoyar la palma de la mano en la
                pantalla sin manchar el dibujo.
              </li>
            </ul>
          </div>

          <div className="guide-step-box">
            <h3>
              <Volume2 size={17} />
              <span>3. Si no escuchas la voz en chino mandarín</span>
            </h3>
            <p>
              En Android, entra a{' '}
              <strong>
                Ajustes → Administración general → Idioma y entrada → Texto a voz
              </strong>{' '}
              (o descarga el idioma <strong>Chino (China)</strong> en Servicios de voz de
              Google).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
