/**
 * BattleMonster: the jointed battle monsters. Every one faces LEFT (towards the hero), nothing needs mirroring.
 * Feet/ground contact at y = 0. Stage placement: translate(236 138). `color` is the AREA colour (island.color); the
 * component applies its own shade() so callers do not.
 * A boss is the same family with extra parts and a per-family wrapper scale (BOSS_K, 1.2 to 1.6): numbers in rig.ts are minion units.
 */
import type { ReactElement } from 'react';
import { BOSS_EYE, EYE, P, PoseProvider, fit, ground, pal, shade, type Pal, type Pose } from './util';
import type { Family } from './rig';
import { Slime } from './monsters/slime';
import { Specter, SPECTER_REST } from './monsters/specter';
import { Wraith, WRAITH_REST } from './monsters/wraith';
import { Golem, GOLEM_REST } from './monsters/golem';
import { Mimic, MIMIC_REST } from './monsters/mimic';
import { Hydra, HYDRA_REST } from './monsters/hydra';
import { Drake, DRAKE_REST } from './monsters/drake';
import { Imp, IMP_REST } from './monsters/imp';

/** boss wrapper scale per family (tuned so every boss fits the 300x150 stage: height <= about 130, right reach <= 62) */
export const BOSS_K: Record<Family, number> = { slime: 1.3, specter: 1.35, golem: 1.12, hydra: 1.1, mimic: 1.3, drake: 1.04, imp: 1.3, wraith: 1.25 };
type Body = (props: { p: Pal; boss: boolean; ec: string }) => ReactElement;
const BODIES: Partial<Record<Family, Body>> = { slime: Slime, specter: Specter, wraith: Wraith, golem: Golem, mimic: Mimic, hydra: Hydra, drake: Drake, imp: Imp };
const RESTS: Partial<Record<Family, Pose>> = { specter: SPECTER_REST, wraith: WRAITH_REST, golem: GOLEM_REST, mimic: MIMIC_REST, hydra: HYDRA_REST, drake: DRAKE_REST, imp: IMP_REST };
const SHADOW: Record<Family, number> = { slime: 36, specter: 24, golem: 32, hydra: 38, mimic: 30, drake: 46, imp: 22, wraith: 24 };

export interface BattleMonsterProps {
  family: Family;
  /** the area colour, island.color */
  color: string;
  boss?: boolean;
  pose?: Pose;
  className?: string;
}

export function BattleMonster({ family, color, boss = false, pose = {}, className }: BattleMonsterProps) {
  const base = fit(shade(color, boss ? -0.08 : -0.12));
  const p = pal(base);
  const Body = BODIES[family];
  return (
    <g data-model={`${family}${boss ? '-boss' : ''}`} className={className} transform={boss ? `scale(${BOSS_K[family]})` : undefined}>
      <PoseProvider value={{ ...pose, rot: { ...RESTS[family]?.rot, ...pose.rot } }}>
        <P n="shadow">{ground(SHADOW[family] * (boss ? 1.05 : 1))}</P>
        {Body && <Body p={p} boss={boss} ec={boss ? BOSS_EYE : EYE} />}
      </PoseProvider>
    </g>
  );
}
