import type { Tutorial } from '../../types';
import { AGENTS } from './agents';
import { AI_APPS } from './aiApps';
import { AI_FUNDAMENTALS } from './aiFundamentals';
import { AI_PRODUCTION } from './aiProduction';
import { ANGULAR } from './angular';
import { ARCHITECTURE } from './architecture';
import { BACKEND } from './backend';
import { CICD } from './cicd';
import { CLOUD } from './cloud';
import { CSHARP } from './csharp';
import { DATABASES } from './databases';
import { DOCKER } from './docker';
import { FINETUNE } from './finetune';
import { FRONTEND } from './frontend';
import { GIT } from './git';
import { GO } from './go';
import { HTML_CSS } from './htmlCss';
import { JAMSTACK } from './jamstack';
import { JAVA } from './java';
import { JAVASCRIPT } from './javascript';
import { LLM } from './llm';
import { MERN } from './mern';
import { ML } from './ml';
import { MOBILE } from './mobile';
import { NEXTJS } from './nextjs';
import { PHP } from './php';
import { PYTHON } from './python';
import { RAG } from './rag';
import { REALTIME } from './realtime';
import { RUBY } from './ruby';
import { RUST } from './rust';
import { SECURITY } from './security';
import { SUMMIT } from './summit';
import { SVELTE } from './svelte';
import { TESTING } from './testing';
import { TYPESCRIPT } from './typescript';
import { VUE } from './vue';
import { WEB } from './web';

/** Step-by-step tutorials keyed by `islandId/questId`. */
export const TUTORIALS: Record<string, Tutorial> = {
  ...prefix('web', WEB),
  ...prefix('html-css', HTML_CSS),
  ...prefix('javascript', JAVASCRIPT),
  ...prefix('git', GIT),
  ...prefix('typescript', TYPESCRIPT),
  // The other files are keyed with the island id already.
  ...AGENTS,
  ...AI_APPS,
  ...AI_FUNDAMENTALS,
  ...AI_PRODUCTION,
  ...ANGULAR,
  ...ARCHITECTURE,
  ...BACKEND,
  ...CICD,
  ...CLOUD,
  ...CSHARP,
  ...DATABASES,
  ...DOCKER,
  ...FINETUNE,
  ...FRONTEND,
  ...GO,
  ...JAMSTACK,
  ...JAVA,
  ...LLM,
  ...MERN,
  ...ML,
  ...MOBILE,
  ...NEXTJS,
  ...PHP,
  ...PYTHON,
  ...RAG,
  ...REALTIME,
  ...RUBY,
  ...RUST,
  ...SECURITY,
  ...SUMMIT,
  ...SVELTE,
  ...TESTING,
  ...VUE,
};

function prefix(islandId: string, map: Record<string, Tutorial>) {
  return Object.fromEntries(Object.entries(map).map(([questId, t]) => [`${islandId}/${questId}`, t]));
}
