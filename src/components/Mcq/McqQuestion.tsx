import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { McqData } from './types';

interface Props {
  data: McqData;
  /** Index of the chosen option, or undefined if not answered yet. */
  chosen: number | undefined;
  onChoose: (option: number) => void;
  lang: Lang;
  /** Text before the question, e.g. "1." */
  prefix?: string;
  className?: string;
}

const optionClass = (state: 'idle' | 'right' | 'wrong') =>
  [
    'block w-full text-start rounded-[14px] mt-2 px-4 py-3 min-h-12 text-[17px] transition-colors',
    state === 'right' && 'bg-success/15 text-success font-semibold',
    state === 'wrong' && 'bg-error/15 text-error',
    state === 'idle' && 'bg-alt text-ink hover:brightness-[0.98] cursor-pointer disabled:cursor-default',
  ]
    .filter(Boolean)
    .join(' ');

/** A multiple-choice card: one answer, then the right option turns green and an explanation appears. */
export default function McqQuestion({ data, chosen, onChoose, lang, prefix, className = '' }: Props) {
  const t = useTranslations(lang);
  const answered = chosen !== undefined;
  const why = answered && chosen !== data.answer ? data.options[chosen]?.why : undefined;

  return (
    <div className={`card p-6 ${className}`}>
      <h3 className="m-0 mb-3.5 text-lg font-semibold">
        {prefix && `${prefix} `}
        {renderInline(data.question)}
      </h3>
      {data.options.map((o, i) => {
        const state = !answered ? 'idle' : i === data.answer ? 'right' : i === chosen ? 'wrong' : 'idle';
        return (
          <button
            key={i}
            type="button"
            className={optionClass(state)}
            onClick={() => onChoose(i)}
            disabled={answered}
            aria-pressed={chosen === i}
          >
            {renderInline(o.text)}
          </button>
        );
      })}
      {answered && (
        <p className="mt-2.5 mb-0 text-[15px] text-sub" aria-live="polite">
          {chosen === data.answer ? `${t('quiz.correct')} ` : why ? <>{renderInline(why)} </> : null}
          {renderInline(data.explanation)}
        </p>
      )}
    </div>
  );
}
