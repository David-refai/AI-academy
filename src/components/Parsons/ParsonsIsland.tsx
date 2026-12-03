import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, useTranslations, type Lang } from '@/i18n';

interface Props {
  /** The lines in the right order. */
  lines: string[];
  /** Starting order: indexes into `lines`. */
  initialOrder: number[];
  /** Called with the ordered lines when the learner moves them into the editor. */
  onUse: (lines: string[]) => void;
  lang: Lang;
}

function Line({ id, text, handleLabel, status }: { id: number; text: string; handleLabel: string; status: 'idle' | 'right' }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={[
        'm-0 flex touch-none items-center gap-3 rounded-[12px] px-3 py-2.5 select-none',
        isDragging ? 'z-10 bg-card shadow-soft' : status === 'right' ? 'bg-success/12' : 'bg-card',
      ].join(' ')}
      {...attributes}
      {...listeners}
      aria-roledescription={handleLabel}
    >
      <span aria-hidden="true" className="cursor-grab text-sub">⋮⋮</span>
      {/* Shown without indentation, which would give the order away; it comes back in the editor */}
      <pre className="m-0 flex-1 overflow-x-auto bg-transparent p-0 text-[14.5px]">{text.trimStart()}</pre>
    </li>
  );
}

/** "Order the lines": drag the solution lines (touch, mouse or keyboard) into the right order. */
export default function ParsonsIsland({ lines, initialOrder, onUse, lang }: Props) {
  const t = useTranslations(lang);
  const [order, setOrder] = useState(initialOrder);
  const [verdict, setVerdict] = useState<{ ok: boolean; firstWrong?: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setOrder((o) => arrayMove(o, o.indexOf(Number(active.id)), o.indexOf(Number(over.id))));
    setVerdict(null);
  };

  // Screen reader messages come from the translation files (positions are 1-based).
  const position = (id: string | number) => order.indexOf(Number(id)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => format(t('parsons.sr.start'), { from: position(active.id) }),
    onDragOver: ({ over }) => (over ? format(t('parsons.sr.over'), { to: position(over.id) }) : undefined),
    onDragEnd: ({ over }) => (over ? format(t('parsons.sr.end'), { to: position(over.id) }) : t('parsons.sr.cancel')),
    onDragCancel: () => t('parsons.sr.cancel'),
  };

  // Compare texts, not indexes, so two identical lines can be swapped freely.
  const check = () => {
    const firstWrong = order.findIndex((idx, pos) => lines[idx] !== lines[pos]);
    setVerdict(firstWrong < 0 ? { ok: true } : { ok: false, firstWrong: firstWrong + 1 });
  };

  return (
    <div className="card mt-4 p-5">
      <h3 className="m-0 mb-1 text-lg font-semibold">{t('parsons.title')}</h3>
      <p className="mt-0 mb-3.5 text-[15px] text-sub">{t('parsons.help')}</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: t('parsons.sr.instructions') } }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol dir="ltr" className="m-0 grid list-none gap-2 rounded-[14px] bg-alt p-2.5">
            {order.map((idx) => (
              <Line key={idx} id={idx} text={lines[idx]} handleLabel={t('parsons.handle')} status={verdict?.ok ? 'right' : 'idle'} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
        <button type="button" className="btn btn-sm" onClick={check}>
          {t('parsons.check')}
        </button>
        {verdict?.ok && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onUse(order.map((i) => lines[i]))}>
            {t('parsons.use')}
          </button>
        )}
        <span aria-live="polite" className={verdict?.ok ? 'font-semibold text-success' : 'text-error'}>
          {verdict && (verdict.ok ? t('parsons.correct') : format(t('parsons.wrong'), { line: verdict.firstWrong ?? 1 }))}
        </span>
      </div>
    </div>
  );
}
