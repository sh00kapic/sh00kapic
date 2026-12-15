export const dayMs = 86400000;
export const dateOf = ms => new Date(ms).toISOString().slice(0,10);

export function publicDays(html) {
  const counts = new Map();
  for (const [,id,count] of html.matchAll(/<tool-tip\b[^>]*\bfor="(contribution-day-[^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /g)) {
    counts.set(id,count==='No'?0:Number(count.replaceAll(',','')));
  }
  const days = [];
  for (const [td] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date=td.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const count=counts.get(td.match(/\bid="([^"]+)"/)?.[1]);
    if (date && Number.isSafeInteger(count)) days.push({date,count});
  }
  days.sort((a,b)=>a.date.localeCompare(b.date));
  const heading=html.match(/([\d,]+)\s+contributions?\s+in the last year/i)?.[1];
  if (days.length<365 || days.length>371 || !heading ||
      streaks(days).total!==Number(heading.replaceAll(',',''))) {
    throw new Error('incomplete public calendar');
  }
  return days;
}

// Largest remainders guarantee a one-to-one mapping between cells and percent.
export function shares(languages) {
  const list = Object.entries(languages).filter(([k,v]) => k !== 'Other' && v > 0)
    .sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'en'));
  const top = list.slice(0,5);
  const other = list.slice(5).reduce((sum, [,bytes]) => sum+bytes, languages.Other || 0);
  if (other) top.push(['Other',other]);
  const total = top.reduce((n,[,b]) => n+b, 0);
  if (!total) return [];
  const parts = top.map(([name,bytes]) => {
    const value = 100*bytes/total;
    return {name, percent:Math.floor(value), fraction:value%1};
  });
  const remaining = 100-parts.reduce((n,p) => n+p.percent,0);
  for (const p of [...parts].sort((a,b) => b.fraction-a.fraction).slice(0,remaining)) p.percent++;
  return parts.filter(p => p.percent);
}

export function streaks(days) {
  let total = 0, run = 0, best = 0, end = -1;
  for (const [i,day] of days.entries()) {
    if (i && Date.parse(day.date)-Date.parse(days[i-1].date) !== dayMs)
      throw new Error('Dates must be consecutive');
    total += day.count;
    run = day.count ? run+1 : 0;
    if (run > best) { best = run; end = i; }
  }
  // An unfinished day without activity does not break yesterday's streak.
  let now = days.length-1;
  if (days[now]?.count === 0) now--;
  let current = 0;
  while (days[now-current]?.count) current++;
  return { total, current, now, best, end, start:end-best+1 };
}

export function sample() {
  const today = Date.now();
  return {
    sample:true, commits:320, prs:38, issues:15, stars:24, repos:10, followers:6,
    languages:{'C++':40,Python:27,JavaScript:16,Rust:9,C:5,Other:3},
    days:Array.from({length:365}, (_,i) => ({
      date:dateOf(today - (364-i)*dayMs), count:(i*17%19)%8
    }))
  };
}
