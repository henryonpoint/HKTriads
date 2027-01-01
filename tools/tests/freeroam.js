// Shops, bed, save and continue after the mission.
const P = G.player, D = G.dir; G.act('new'); Object.assign(G.save, { missions: ['red-envelope'], checkpoint: 'free', cash: 6000, pos: [-7.5, 0.15, 30, 0] }); G.restart(); await T.run(1.5);
const use = async (id) => { const i = G.inter.find((x) => x.id == id), c = G.save.cash; P.teleport(i.p.x, i.p.y + 0.05, i.p.z, 0); await T.run(0.3); T.tap('use'); await T.run(3); return c - G.save.cash; };
P.hp = 40; T.ok((await use('eat')) > 0 && P.hp > 40, 'noodles cost money and heal'); const j = G.save.jacket; T.ok((await use('coat')) > 0 && G.save.jacket != j, 'jacket bought and worn'); T.ok((await use('arm0')) > 0 && P.mags.pistol, 'pistol bought'); await use('bed');
const cash = G.save.cash, jacket = G.save.jacket; await G.commit('free'); G.act('quit'); await T.run(1); T.ok(G.menuOn, 'title screen'); G.act('continue'); await T.run(2); T.ok(P.st == 'free' && G.save.cash == cash && G.save.jacket == jacket && P.mags.pistol, 'continue restores cash, jacket and pistol');
G.act('pause'); T.tap('pause'); await T.run(0.1); const was = G.paused; G.act('resume'); await T.run(0.1); T.ok(was && !G.paused, 'pause and resume');
