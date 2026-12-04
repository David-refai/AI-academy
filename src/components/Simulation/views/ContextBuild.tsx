import { PromptBox, ReplyBox } from '@/components/ContextBuilder/ContextParts';
import type { ContextLine } from '@/components/ContextBuilder/types';
import { useTranslations } from '@/i18n';
import type { SimulationViewProps } from '../types';

/**
 * View "context-build" (lesson 1.2): what the Agent sees (the prompt, growing one element per step)
 * beside its reply, each paragraph marked with the element it came from. `before` shows the weak
 * prompt and its reply above, for the last step's comparison. The texts are written by the build
 * from context-builder.<lang>.json, and checked against it (lesson-checks.ts, 11).
 */
export interface ContextBuildScene {
  /** The cards in the prompt, for the build check */
  cards: string[];
  prompt: ContextLine[];
  reply: ContextLine[];
  before?: { prompt: ContextLine[]; reply: ContextLine[] };
}

function Pair({ prompt, reply, lang }: { prompt: ContextLine[]; reply: ContextLine[]; lang: SimulationViewProps['lang'] }) {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <PromptBox lines={prompt} lang={lang} />
      <ReplyBox lines={reply} lang={lang} />
    </div>
  );
}

export default function ContextBuild({ scene, caption, lang }: SimulationViewProps<ContextBuildScene>) {
  const t = useTranslations(lang);
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      {scene.before ? (
        <div className="flex flex-col gap-3">
          <div>
            <p className="m-0 mb-1 text-[13px] font-semibold">{t('ctx.weak')}</p>
            <Pair prompt={scene.before.prompt} reply={scene.before.reply} lang={lang} />
          </div>
          <div>
            <p className="m-0 mb-1 text-[13px] font-semibold">{t('ctx.full')}</p>
            <Pair prompt={scene.prompt} reply={scene.reply} lang={lang} />
          </div>
        </div>
      ) : (
        <Pair prompt={scene.prompt} reply={scene.reply} lang={lang} />
      )}
    </>
  );
}
