# Combat model

- Side-view 960×540 stage, single ground plane plus full jump arc.
- Attack = startup → active hitbox window → recovery; whiffing is
  punishable, blocking (hold away vs an active attack) cuts damage to
  chip (~15% + 1).
- Hitstun 0.28s + knockback velocity; air hits pop the victim up.
- Projectiles travel horizontally, die on hit or after 2.2s / bounds.
- KO → round end → best-of-3 (first to 2 round wins) → match end.
- 99-second round timer; timeout decided by remaining HP.
