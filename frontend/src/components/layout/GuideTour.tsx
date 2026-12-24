import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Compass } from 'lucide-react';
import '../../styles/guide-tour.css';

type GuideStep = { selector: string; title: string; description: string; choices?: string };

const planSelector = '[data-guide-target="plan-itinerary"]';
const steps: GuideStep[] = [
  {
    selector: '.hero-actions a[href="/explorar"]',
    title: 'Explora los itinerarios',
    description:
      'Pulsa Explorar itinerarios para conocer los recorridos y sus condiciones por etapa.',
  },
  {
    selector: '[data-guide-target="choose-itinerary"]',
    choices: '[data-guide-choice]',
    title: 'Elige tu itinerario',
    description: 'Pulsa la tarjeta del recorrido que quieres planificar.',
  },
  {
    selector: planSelector,
    title: 'Planifica tu itinerario',
    description: 'Pulsa Planificar este itinerario para usar el recorrido que está seleccionado.',
  },
  {
    selector: '[data-guide-target="planner-next-0"]',
    title: 'Configura las salidas',
    description:
      'Cada alternativa tiene su propio itinerario, fecha y hora. Puedes comparar dos horarios de la misma ruta. Pulsa Continuar para ver las preferencias.',
  },
  {
    selector: '[data-guide-target="planner-next-1"]',
    title: 'Define tus preferencias',
    description:
      'La temperatura mínima y el viento máximo deseados son opcionales. Sirven para identificar qué etapas se ajustan a tus preferencias. Pulsa Continuar.',
  },
  {
    selector: '[data-guide-target="planner-next-2"]',
    title: 'Confirma las restricciones',
    description:
      'Puedes indicar cuánto tiempo tienes y en qué horario puedes operar. Pulsa Revisar evaluación para ver el resumen de las alternativas y sus condiciones de operación.',
  },
  {
    selector: '[data-guide-target="evaluate-plan"]',
    title: 'Revisa y evalúa las salidas',
    description:
      'El resumen reúne las salidas, preferencias y restricciones. Pulsa Evaluar para comparar las condiciones por etapa y preparar una ficha de salida.',
  },
];

type Spotlight = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  cardLeft: number;
  cardTop: number;
  viewportWidth: number;
  viewportHeight: number;
};

const gap = 12;
const inset = 6;
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

function readSpotlight(target: HTMLElement, card: HTMLElement): Spotlight {
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const rect = target.getBoundingClientRect();
  const left = Math.round(clamp(rect.left - inset, 0, viewportWidth));
  const right = Math.round(clamp(rect.right + inset, 0, viewportWidth));
  const top = Math.round(clamp(rect.top - inset, 0, viewportHeight));
  const bottom = Math.round(clamp(rect.bottom + inset, 0, viewportHeight));
  const cardWidth = card.offsetWidth;
  const cardHeight = card.offsetHeight;
  const roomAbove = top - gap * 2;
  const roomBelow = viewportHeight - bottom - gap * 2;
  const beside = right + cardWidth + gap * 2 <= viewportWidth;
  const leftOf = left >= cardWidth + gap * 2;
  const placeAtSide = Math.max(roomAbove, roomBelow) < cardHeight && (beside || leftOf);
  const below = roomBelow >= cardHeight || roomBelow >= roomAbove;
  return {
    left,
    right,
    top,
    bottom,
    viewportWidth,
    viewportHeight,
    cardLeft: clamp(
      placeAtSide ? (beside ? right + gap : left - cardWidth - gap) : left,
      gap,
      viewportWidth - cardWidth - gap,
    ),
    cardTop: clamp(
      placeAtSide ? top : below ? bottom + gap : top - cardHeight - gap,
      gap,
      viewportHeight - cardHeight - gap,
    ),
  };
}

export function GuideTour({ onClose }: { onClose: (skipped: boolean) => void }) {
  const [index, setIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null);
  const [itineraryName, setItineraryName] = useState<string>();
  const card = useRef<HTMLElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const target = useRef<HTMLElement | null>(null);
  const controls = useRef<HTMLElement[]>([]);
  const step = steps[index];

  useEffect(() => {
    const panel = card.current;
    if (!panel) return;
    let frame = 0;
    let followUntil = 0;
    const previousDescriptions = new Map<HTMLElement, string | null>();

    function restoreDescription() {
      for (const [element, description] of previousDescriptions) {
        if (description === null) element.removeAttribute('aria-describedby');
        else element.setAttribute('aria-describedby', description);
      }
      previousDescriptions.clear();
    }

    function measure() {
      frame = 0;
      if (!panel) return;
      const candidate = document.querySelector<HTMLElement>(step.selector);
      const nextControls = candidate?.getClientRects().length
        ? step.choices
          ? Array.from(candidate.querySelectorAll<HTMLElement>(step.choices))
          : [candidate]
        : [];
      const next = nextControls.length ? candidate : null;
      const arriving =
        next !== target.current ||
        nextControls.length !== controls.current.length ||
        nextControls.some((control, index) => control !== controls.current[index]);
      if (arriving) {
        restoreDescription();
        if (target.current) observer?.unobserve(target.current);
        target.current = next;
        controls.current = nextControls;
        if (next) {
          for (const control of nextControls) {
            const description = control.getAttribute('aria-describedby');
            previousDescriptions.set(control, description);
            control.setAttribute(
              'aria-describedby',
              [description, 'argon-guide-instruction'].filter(Boolean).join(' '),
            );
          }
          nextControls[0]?.focus({ preventScroll: true });
          observer?.observe(next);
          followUntil = performance.now() + 320;
        } else {
          skip.current?.focus({ preventScroll: true });
        }
      }
      if (next && performance.now() < followUntil) {
        const rect = next.getBoundingClientRect();
        const header = app?.querySelector('.sidebar')?.getBoundingClientRect().bottom ?? 0;
        const room = Math.max(rect.top, window.innerHeight - rect.bottom);
        if (
          rect.top < header ||
          rect.bottom > window.innerHeight - gap ||
          (arriving && room < panel.offsetHeight + gap * 2)
        ) {
          window.scrollTo({
            top:
              window.scrollY +
              rect.top -
              Math.max(header + gap, (window.innerHeight - rect.height) / 2),
            behavior: 'instant',
          });
        }
      }
      const position = next ? readSpotlight(next, panel) : null;
      setSpotlight((previous) =>
        JSON.stringify(previous) === JSON.stringify(position) ? previous : position,
      );
      if (performance.now() < followUntil) {
        if (
          next &&
          !nextControls.some((control) => control === document.activeElement) &&
          document.activeElement !== skip.current
        ) {
          nextControls[0]?.focus({ preventScroll: true });
        }
        schedule();
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(panel);
    const mutation = new MutationObserver(schedule);
    const app = document.querySelector('.app-shell');
    if (app) mutation.observe(app, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    skip.current?.focus({ preventScroll: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      mutation.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      restoreDescription();
      target.current = null;
      controls.current = [];
    };
  }, [step]);

  useEffect(() => {
    function findControl(node: Node) {
      return controls.current.find((control) => control.contains(node));
    }

    function blockOutsidePress(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (findControl(event.target) || card.current?.contains(event.target)) return;
      event.preventDefault();
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || !(event.target instanceof Node)) return;
      const control = findControl(event.target);
      if (control) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        if (index === steps.length - 1) onClose(false);
        else {
          if (control.dataset.guideChoice) setItineraryName(control.dataset.guideChoice);
          setSpotlight(null);
          setIndex(index + 1);
        }
      } else if (!card.current?.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        const focusable = [...controls.current, skip.current].filter((value) => value !== null);
        const current = focusable.findIndex((control) => control === document.activeElement);
        const next =
          current < 0
            ? event.shiftKey
              ? focusable.length - 1
              : 0
            : (current + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length;
        focusable[next]?.focus({
          preventScroll: !steps[index].choices || focusable[next] === skip.current,
        });
      }
    }

    function keepGuideFocus(event: FocusEvent) {
      if (
        controls.current.some((control) => control === event.target) ||
        event.target === skip.current
      )
        return;
      queueMicrotask(() => {
        if (
          !card.current ||
          controls.current.some((control) => control === document.activeElement) ||
          document.activeElement === skip.current
        )
          return;
        (controls.current[0] ?? skip.current)?.focus({ preventScroll: true });
      });
    }

    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerdown', blockOutsidePress, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', keepGuideFocus);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerdown', blockOutsidePress, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', keepGuideFocus);
    };
  }, [index, onClose]);

  const path = spotlight
    ? 'M0 0H' +
      spotlight.viewportWidth +
      'V' +
      spotlight.viewportHeight +
      'H0Z M' +
      spotlight.left +
      ' ' +
      spotlight.top +
      'H' +
      spotlight.right +
      'V' +
      spotlight.bottom +
      'H' +
      spotlight.left +
      'Z'
    : undefined;

  return createPortal(
    <div className="guide-overlay">
      <svg className="guide-mask" width="100%" height="100%" aria-hidden="true">
        {path ? <path d={path} fillRule="evenodd" /> : <rect width="100%" height="100%" />}
      </svg>
      {spotlight && (
        <span
          className="guide-outline"
          aria-hidden="true"
          style={{
            left: spotlight.left,
            top: spotlight.top,
            width: spotlight.right - spotlight.left,
            height: spotlight.bottom - spotlight.top,
          }}
        />
      )}
      <section
        ref={card}
        className="guide-card"
        role="dialog"
        aria-labelledby="argon-guide-title"
        aria-describedby="argon-guide-instruction"
        style={spotlight ? { left: spotlight.cardLeft, top: spotlight.cardTop } : undefined}
      >
        <div className="guide-kicker">
          <Compass size={17} aria-hidden="true" /> Guía de ARGON
          <span>
            Paso {index + 1} de {steps.length}
          </span>
        </div>
        <h2 id="argon-guide-title">{step.title}</h2>
        <p id="argon-guide-instruction">
          {step.selector === planSelector && itineraryName
            ? `Pulsa «Planificar este itinerario» para llevar ${itineraryName} al planificador.`
            : step.description}
        </p>
        <button ref={skip} type="button" className="guide-skip" onClick={() => onClose(true)}>
          Omitir guía
        </button>
      </section>
    </div>,
    document.body,
  );
}
