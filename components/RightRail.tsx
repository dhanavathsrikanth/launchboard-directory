import Link from 'next/link';
import { getBoard, getWeekList, type BoardProduct } from '@/lib/db/queries';
import { Megaphone, Flame, ArrowRight, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import styles from './RightRail.module.css';
import { isoWeek, shiftWeek, weekKey, type Week } from '@/lib/weeks';

export async function RightRail(){
  let entries: BoardProduct[] = [];
  let previousWeek: Week | undefined;
  let past: Week | undefined;

  try {
    const weeks = await getWeekList(12);
    const previous = shiftWeek(isoWeek(new Date()), -1);
    previousWeek = weeks.find(candidate => weekKey(candidate) === weekKey(previous));
    past = previousWeek ?? weeks[1] ?? weeks[0];
    if (past) {
      entries = await getBoard(past.year, past.week);
    }
  } catch (err) {
    console.error('Failed to load RightRail data:', err);
  }

  return (
    <aside className={`right-rail ${styles.rail}`} aria-label="Community highlights">
      <div className="rail-sticky">
        <div className={styles.toolbar}>
          <Button asChild variant="ghost" size="sm" className={styles.advertise}>
            <Link href="/pricing#advertise"><Megaphone size={18}/>Advertise</Link>
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild variant="ghost" size="icon" className={styles.streak}>
                <Link href="/dashboard/streaks" aria-label="Your streak"><Flame size={25}/></Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">View your streak</TooltipContent>
          </Tooltip>
        </div>

        <Link href="/pricing#advertise" className={styles.adCard}>
          <span><Megaphone size={19}/></span>
          <strong>Your ad here</strong>
          <small>From $29 per ISO week</small>
        </Link>

        <section className={styles.leaderboard} aria-label={previousWeek ? "Last week's best" : "Community favourites"}>
          <div className={styles.heading}>
            <Trophy size={15}/>
            <h2>{previousWeek ? "Last week's best" : "Community favourites"}</h2>
            <Link href={past ? `/week/${past.year}/${past.week}` : '/top'} aria-label="View leaderboard">
              <ArrowRight size={16}/>
            </Link>
          </div>

          {entries.slice(0, 3).map((p, i) => (
            <Link className={styles.product} key={p.id} href={`/products/${p.slug}?from=right_rail`}>
              <img src={p.logoUrl} alt="" width={44} height={44}/>
              <span className={styles.productCopy}>
                <strong>
                  {p.name}
                  <span className={`${styles.medal} ${styles[`rank${i+1}`]}`} aria-label={`Rank ${i+1}`}>
                    <Trophy size={13}/><b>{i+1}</b>
                  </span>
                </strong>
                <small>{p.tagline}</small>
              </span>
              <span className={styles.votes}><Flame size={13}/>{p.upvotes}</span>
            </Link>
          ))}

          {!entries.length && (
            <p className={styles.empty}>Weekly favourites appear here after products launch.</p>
          )}
        </section>
      </div>
    </aside>
  );
}
