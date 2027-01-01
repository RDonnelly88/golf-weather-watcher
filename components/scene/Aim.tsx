import { GROUND, across, type World } from "@/components/scene/world";
import { ownShot } from "@/lib/scene";

const DOTS = 7;
/** The share of the way it shows. Any more and there'd be nothing left to judge. */
const SHOWN = 0.34;

/** Where a shot's going to start off, as the club's pulled back. It doesn't know about the wind. */
export default function Aim({ pull, world }: { pull: number; world: World }) {
  const { along } = ownShot(pull, { wind: 0, blowing: 1 });
  const reach = across(world, along) - world.ball;
  const height = 80 + reach * 0.5;

  return (
    <g fill="var(--sun)" stroke="var(--ink)" strokeWidth="0.8">
      {Array.from({ length: DOTS }, (_, i) => {
        const through = ((i + 1) / DOTS) * SHOWN;
        return (
          <circle
            key={through}
            cx={world.ball + reach * through}
            cy={GROUND - 2 - height * 4 * through * (1 - through)}
            r={3.4 - i * 0.25}
          />
        );
      })}
      <circle cx={world.ball} cy={GROUND - 2} r="3.6" />
    </g>
  );
}
