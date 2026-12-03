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
  /**
   * Help mode («اختر الصحيح»): a wrong choice shows only why it is wrong, without marking the
   * right option or showing the explanation, so the learner can try again.
   */
  keepAnswerHidden?: boolean;
}

const optionClass = (state: 'idle' | 'right' | 'wrong') =>
  ['opt', state === 'right' && 'is-right', state === 'wrong' && 'is-wrong'].filter(Boolean).join(' ');

/** A compact multiple-choice question: one answer, then the right option turns green and an explanation appears. */
export default function McqQuestion({ data, chosen, onChoose, lang, prefix, className = '', keepAnswerHidden = false }: Props) {
  const t = useTranslations(lang);
  const answered = chosen !== undefined;
  const why = answered && chosen !== data.answer ? data.options[chosen]?.why : undefined;
  const reveal = answered && (chosen === data.answer || !keepAnswerHidden);

  return (
    <div className={className}>
      <p className="m-0 mb-2 font-semibold">
        {prefix && `${prefix} `}
        {renderInline(data.question)}
      </p>
      <div className="flex flex-wrap gap-2">
      {data.options.map((o, i) => {
        const state = !answered
          ? 'idle'
          : i === chosen
            ? i === data.answer
              ? 'right'
              : 'wrong'
            : reveal && i === data.answer
              ? 'right'
              : 'idle';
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
      </div>
      {answered && (
        <p className="mt-2 mb-0 text-[14px] text-sub" aria-live="polite">
          {chosen === data.answer ? `${t('quiz.correct')} ` : why ? <>{renderInline(why)} </> : null}
          {reveal && renderInline(data.explanation)}
        </p>
      )}
    </div>
  );
}
