import { useEffect, type ReactNode } from 'react';

type ModalProps = {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
};

export default function Modal({ titulo, aoFechar, children }: ModalProps) {
  useEffect(() => {
    function fecharComEsc(event: KeyboardEvent) {
      if (event.key === 'Escape') aoFechar();
    }
    window.addEventListener('keydown', fecharComEsc);
    return () => window.removeEventListener('keydown', fecharComEsc);
  }, [aoFechar]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
      <section
        aria-labelledby="modal-titulo"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        role="dialog"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold" id="modal-titulo">{titulo}</h2>
          <button
            aria-label="Fechar janela"
            className="min-h-11 min-w-11 rounded-lg text-xl"
            onClick={aoFechar}
            type="button"
          >
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
