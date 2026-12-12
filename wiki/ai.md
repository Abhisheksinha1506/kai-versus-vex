# CPU opponent

VEX is driven by a simple behavior layer each frame:

- Close distance by walking toward the player; random jumps/hops.
- In range: probabilistic punch/kick pressure.
- Occasionally inputs the down-forward-attack gesture for Thread Shot.
- Reactively holds away when the player attacks nearby (block chance).

It is deliberately beatable — pressure windows and whiff punishment
reward the human player.
