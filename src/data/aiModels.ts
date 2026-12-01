export const FREE_AI_MODELS = [
  {
    id: 'nvidia/nemotron-3.5-lightning-free',
    name: 'NVIDIA Nemotron 3.5 Lightning',
  },
  {
    id: 'reflection/beam-free',
    name: 'Reflection Beam',
  },
] as const;

export type FreeAIModelId = (typeof FREE_AI_MODELS)[number]['id'];
export const DEFAULT_AI_MODEL: FreeAIModelId = FREE_AI_MODELS[0].id;
