'use strict';
// Surviving docs: 2D fighter, demo roster a martial artist + an acrobat, controls in
// fighters inspired by the archetypes: a ki-burst martial artist (martial-arts)
// and a web-slinger (acrobat). Controls/feel follow the manual.
const DATA = {
  stage: { w: 960, ground: 420, ceiling: 60 },
  round: { time: 99, winsNeeded: 2 },
  fighters: {
    // martial-arts: balanced, ki projectile + charge kick
    kai: {
      name: 'KAI', title: 'Pulse Adept', color: '#ff7043', trim: '#ffb300',
      speed: 210, jumpV: -640, gravity: 2000, hp: 100,
      // attacks: [startup, active, recovery, dmg, range, knockback]
      punch:  { s: 0.06, a: 0.08, r: 0.18, dmg: 6,  range: 52,  kb: 140,  lunge: 60 },
      kick:   { s: 0.10, a: 0.10, r: 0.26, dmg: 10, range: 66,  kb: 260,  lunge: 110 },
      air:    { s: 0.05, a: 0.12, r: 0.15, dmg: 8,  range: 58,  kb: 200,  lunge: 40 },
      crouch: { s: 0.05, a: 0.10, r: 0.20, dmg: 7,  range: 50,  kb: 180,  lunge: 30 },
      specials: {
        proj:  { cd: 1.6, dmg: 12, speed: 420, color: '#4fc3f7', name: 'Pulse Blast' },
        charge:{ cd: 3.0, dmg: 18, range: 90, kb: 420, name: 'Dragon Kick' },
      },
    },
    // acrobat: faster, web projectile + super-hold punch
    vex: {
      name: 'VEX', title: 'Thread Slinger', color: '#42a5f5', trim: '#e53935',
      speed: 240, jumpV: -680, gravity: 2000, hp: 100,
      punch:  { s: 0.05, a: 0.08, r: 0.16, dmg: 5,  range: 50,  kb: 120,  lunge: 70 },
      kick:   { s: 0.08, a: 0.10, r: 0.24, dmg: 8,  range: 62,  kb: 220,  lunge: 120 },
      air:    { s: 0.04, a: 0.12, r: 0.14, dmg: 7,  range: 56,  kb: 180,  lunge: 50 },
      crouch: { s: 0.04, a: 0.10, r: 0.18, dmg: 6,  range: 48,  kb: 160,  lunge: 40 },
      specials: {
        proj:  { cd: 1.2, dmg: 8,  speed: 500, color: '#ffffff', name: 'Thread Shot' },
        charge:{ cd: 2.5, dmg: 14, range: 70, kb: 380, name: 'Super Hold' },
      },
    },
  },
  physics: { hurtstunBase: 0.28, blockDmgMul: 0.15, blockChip: 1, roundEndT: 2.2, projSpeedDecay: 0 },
};
if (typeof module !== 'undefined') module.exports = DATA;
