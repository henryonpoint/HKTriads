// One leg of The Red Envelope, played by the bot through the real input layer. FROM and TO are checkpoint names; TO 'free' is the end of the mission.
const D = G.dir, P = G.player; let last = '', deaths = 0, t = 0, doneAt = 0; G.act('new'); if (FROM != 'start') { G.save.checkpoint = FROM; if (FROM == 'escape' || FROM == 'meet') G.save.weapons = { pistol: { mag: 8, res: 40 } }; G.restart(); }
await T.run(FROM == 'start' && TO == 'free' ? 600 : 240, (i) => { t = i / 60; const I = G.input; if (G.save.checkpoint != last) { last = G.save.checkpoint; T.log(t.toFixed(0) + 's', last, 'hp', P.hp | 0); }
  if (TO == 'free' ? G.save.missions.length && P.st == 'free' : last == TO) { if (!doneAt) doneAt = t; if (t - doneAt > 1) return false; }
  if (D.failed) { deaths++; T.log(t.toFixed(0) + 's', 'down at', last); if (deaths > 4) return false; G.act('retry'); return; }
  if (D.choosing) { if (i % 30 == 0) T.click(0); return; } if (P.st == 'scene') { T.stop(); if (i % 20 == 0) T.tap('skip'); return; } I.aim = false; if (P.st != 'free') return;
  const gun = !Object.keys(P.mags).length && G.enemies.some((e) => e.gun) && G.picks.find((k) => k.kind != 'cash'); if (gun) { if (gun.p.distanceTo(P.pos) > 0.7) T.goto(gun.p, true); else { T.stop(); if (i % 10 == 0) T.tap('use'); } return; }
  if (i % 1200 == 1199 && T.near(40)) T.log('foe', T.near(40).state, T.near(40).pos, 'from', P.pos, 'mags', P.mags); if (T.near(14) || T.near(40)?.state == 'fight') { T.fight(i); return; } const act = G.inter.find((x) => x.p.distanceTo(P.pos) < x.r * 0.8 && x.text() && x.id != 'fish'); if ((act || G.picks.some((k) => k.p.distanceTo(P.pos) < 1)) && i % 20 == 0) T.tap('use');
  if (D.mark && Math.hypot(D.mark.x - P.pos.x, D.mark.z - P.pos.z) > 0.9) T.goto(D.mark, true); else T.stop();
  if (i % 1200 == 0 && i) T.log(t.toFixed(0) + 's at', P.pos.toArray().map((v) => +v.toFixed(1)), 'going to', D.mark); });
T.log('deaths', deaths, 'game seconds', t.toFixed(0)); T.ok(doneAt > 0, `reached ${TO} from ${FROM}`);
if (TO == 'free') { T.ok(G.save.missions.includes('red-envelope'), 'mission recorded'); T.ok(G.save.cash > 3000, 'paid'); T.ok(G.save.unlocked.includes('collection-day'), 'next job unlocked'); }
