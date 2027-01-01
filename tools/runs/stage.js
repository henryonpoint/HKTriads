// The recorded run always starts from this exact state. Returns when Kit is on the pavement with one armed thug ahead.
globalThis.STAGE = async () => {
  const P = G.player; for (const e of ['#ui']) document.querySelector(e).style.visibility = 'hidden'; Object.assign(G.save, { missions: ['red-envelope'], checkpoint: 'free', pos: [-7, 0.15, 34, Math.PI] });
  G.menuOn = false; G.playing = true; G.ui.menu(null); G.restart(); G.dir.cancel(); P.st = 'free'; G.r.fx.fade = 0; G.r.fx.bars = 0; G.rain = G.rainT = 0.6; G.police.enabled = false; P.give('pistol', 8, 40); P.equip(null); P.teleport(-7, 0.15, 34, Math.PI); G.crowd.update(0.1, true);
  const e = await G.dir.foe('thug1', [-6.6, 0.15, 2], { gun: 'pistol', hp: 100, yaw: 0, group: 'run' }); e.active = false; await T.run(1); let n = 0; const f = G.frame.bind(G); G.frame = (d) => { if (++n == 180) e.active = true; f(d); }; return e;
};
// The bot that recorded it: sprint up the street, draw, aim, fire until the thug is down.
globalThis.BOT = async (foe) => {
  const P = G.player, V = P.pos.constructor; await T.run(2.6, () => T.steer(new V(-7, 0.15, 8), true)); T.stop(); await T.run(0.4); T.tap('w2'); let n = 0, t = 0;
  await T.run(9, (i) => { if (foe.dead) return ++t < 50; const c = foe.chest(), a = T.face(c.x, c.z, 0.3, c.y); G.input.aim = true; if (a < 0.02 && i > 45 && i % 26 == 0) { G.input.fireP = true; n++; } }); G.input.aim = false; T.log('fired', n, 'foe down', foe.dead);
};
